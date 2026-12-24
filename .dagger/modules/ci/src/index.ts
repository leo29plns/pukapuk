import {
  type Container,
  type Directory,
  dag,
  type Secret,
  type Workspace,
} from "@dagger.io/core";
import { check, func, object } from "@dagger.io/module";

import { GitHub } from "./github.js";

const RELEASE_BRANCH = /^(release|hotfix)\//;
const VERSION_FILES = ["package.json", "CHANGELOG.md", ".changeset"];

/** Checks, image and releases of Pukapuk. moon stays the source of the tasks. */
@object()
export class Ci {
  source: Directory;
  history: Directory;

  constructor(ws: Workspace) {
    this.source = ws.directory("/", { exclude: [".git"], gitignore: true });
    this.history = ws.directory("/.git");
  }

  /** Format and lint. */
  @func()
  @check()
  async lint(): Promise<void> {
    await this.moon(this.workspace(), ":lint").sync();
  }

  @func()
  @check()
  async typecheck(): Promise<void> {
    await this.moon(this.workspace(), ":typecheck").sync();
  }

  /** Unit and integration tests. */
  @func()
  @check()
  async test(): Promise<void> {
    await this.moon(this.withMediaTools(), ":test").sync();
  }

  /** Browser journeys on the production build. */
  @func()
  @check()
  async e2e(): Promise<void> {
    const browsers = this.withMediaTools()
      .withEnvVariable("PLAYWRIGHT_BROWSERS_PATH", "/ms-playwright")
      .withMountedCache("/ms-playwright", dag.cacheVolume("playwright"))
      .withExec([
        ..."pnpm --dir apps/e2e exec playwright install --with-deps".split(" "),
        "chromium",
        "webkit",
      ]);
    await this.moon(browsers, "e2e:e2e").sync();
  }

  /** Every package, built as the image needs it. */
  @func()
  @check()
  async build(): Promise<void> {
    await this.moon(this.workspace(), ":build").sync();
  }

  /** The production image, built from the Containerfile. */
  @func()
  image(): Container {
    return this.source.dockerBuild({ dockerfile: "Containerfile" });
  }

  /** The image starts on an empty volume and reports itself healthy. */
  @func()
  @check()
  async imageStarts(): Promise<void> {
    const app = this.image()
      .withEnvVariable("WEB_ALLOWED_HOSTS", "app")
      .withExposedPort(3000)
      .asService();
    await this.image()
      .withServiceBinding("app", app)
      .withExec([
        "node",
        "--eval",
        `const { status } = await fetch("http://app:3000/api/health");
         if (status !== 200) throw new Error("Unhealthy: " + status);`,
      ])
      .sync();
  }

  /** Every check at once, as `dagger check` does. */
  @func()
  async ci(): Promise<void> {
    await Promise.all([
      this.lint(),
      this.typecheck(),
      this.test(),
      this.build(),
      this.imageStarts(),
      this.e2e(),
    ]);
  }

  /** Rules of a pull request: its commits, its target and its changeset. */
  @func()
  async pullRequest(
    /** Git reference of the target, such as origin/develop. */
    base: string,
    /** Name of the source branch. */
    head: string,
  ): Promise<void> {
    const repository = this.repository();
    await repository
      .withExec(["pnpm", "exec", "commitlint", "--from", base, "--to", "HEAD"])
      .sync();

    const target = base.replace(/^origin\//, "");
    if (target === "main") {
      if (!RELEASE_BRANCH.test(head)) {
        throw new Error("Only release/* and hotfix/* go to main");
      }
      return;
    }
    if (head === "main") {
      return;
    }
    const added = await repository
      .withExec([
        ..."git diff --name-only --diff-filter=A".split(" "),
        `${base}...HEAD`,
        "--",
        ".changeset/*.md",
      ])
      .stdout();
    if (added.trim() === "") {
      throw new Error(
        "This pull request has no changeset. Run `pnpm changeset`, or `pnpm changeset --empty` when users will see no difference.",
      );
    }
    await repository
      .withExec(["pnpm", "exec", "changeset", "status", "--since", base])
      .sync();
  }

  /**
   * Publishes what the branch calls for: a release candidate from release/* and
   * hotfix/*, the final version from main.
   */
  @func({ cache: "never" })
  async release(
    branch: string,
    /** GitHub repository, as owner/name. */
    repository: string,
    /** Image address without its tag. */
    image: string,
    username: string,
    password: Secret,
    token: Secret,
    /** Turns the candidate into the final version and proposes it to main. */
    finalize = false,
  ): Promise<string> {
    const github = new GitHub(repository, await token.plaintext());
    const publish = (version: string, tags: string[]) =>
      this.publish(repository, image, username, password, version, tags);

    if (branch === "main") {
      return this.releaseFinal(github, publish);
    }
    if (!RELEASE_BRANCH.test(branch)) {
      throw new Error(`${branch} is not a release/* or hotfix/* branch`);
    }
    return finalize
      ? this.finalizeVersion(github, branch, repository, token)
      : this.releaseCandidate(github, publish, branch, repository, token);
  }

  private async releaseCandidate(
    github: GitHub,
    publish: (version: string, tags: string[]) => Promise<void>,
    branch: string,
    repository: string,
    token: Secret,
  ): Promise<string> {
    const versioned = this.changeVersion(
      "test -f .changeset/pre.json || pnpm exec changeset pre enter rc",
    );
    const version = await this.versionOf(versioned.file("package.json"));
    if (version === (await this.versionOf(this.source.file("package.json")))) {
      return "No new changeset: nothing to release";
    }
    const tag = `v${version}`;
    await publish(version, [version, "rc"]);
    await this.push(versioned, repository, token, version, [
      `HEAD:refs/heads/${branch}`,
      `HEAD:refs/tags/${tag}`,
    ]);
    await github.createRelease(tag, await this.notes(versioned), true);
    return `Released ${tag}`;
  }

  private async finalizeVersion(
    github: GitHub,
    branch: string,
    repository: string,
    token: Secret,
  ): Promise<string> {
    const versioned = this.changeVersion(
      "test ! -f .changeset/pre.json || pnpm exec changeset pre exit",
    );
    const version = await this.versionOf(versioned.file("package.json"));
    if (version !== (await this.versionOf(this.source.file("package.json")))) {
      await this.push(versioned, repository, token, version, [
        `HEAD:refs/heads/${branch}`,
      ]);
    }
    const url = await github.openPullRequest(
      branch,
      "main",
      `chore(release): v${version}`,
    );
    // GitHub starts no workflow for what a workflow pushes, except this one.
    await github.runWorkflow("ci.yml", branch);
    return `v${version} is ready: ${url}`;
  }

  private async releaseFinal(
    github: GitHub,
    publish: (version: string, tags: string[]) => Promise<void>,
  ): Promise<string> {
    const version = await this.versionOf(this.source.file("package.json"));
    const pending = await this.source.glob(".changeset/**/*.md");
    const tag = `v${version}`;
    if (version.includes("-") || pending.length > 0) {
      return `${version} is not a final version: nothing to release`;
    }
    if (await github.hasTag(tag)) {
      return `${tag} is already released`;
    }
    const minor = version.split(".").slice(0, 2).join(".");
    await publish(version, [version, minor, "latest"]);
    const repository = this.repository();
    const commit = await repository
      .withExec(["git", "rev-parse", "HEAD"])
      .stdout();
    await github.createRelease(
      tag,
      await this.notes(repository),
      false,
      commit.trim(),
    );
    const url = await github.openPullRequest(
      "main",
      "develop",
      `chore(release): bring ${tag} back to develop`,
    );
    await github.runWorkflow("ci.yml", "main");
    return `Released ${tag}. Bring it back to develop: ${url}`;
  }

  /** Every dependency and build, exactly as the image has them. */
  private workspace(): Container {
    return this.source.dockerBuild({
      dockerfile: "Containerfile",
      target: "build",
    });
  }

  private withMediaTools(): Container {
    return this.withPackages("ffmpeg", "libheif-examples");
  }

  private withPackages(...packages: string[]): Container {
    return this.workspace()
      .withExec(["apt-get", "update"])
      .withExec([
        ..."apt-get install -y --no-install-recommends".split(" "),
        ...packages,
      ]);
  }

  private moon(container: Container, task: string): Container {
    return container.withExec(["pnpm", "exec", "moon", "run", task]);
  }

  /** The workspace with its Git history. */
  private repository(): Container {
    return this.withPackages("git")
      .withDirectory(".git", this.history)
      .withExec(["git", "config", "--global", "safe.directory", "*"]);
  }

  private changeVersion(mode: string): Container {
    return this.repository()
      .withExec(["sh", "-c", mode])
      .withExec(["pnpm", "exec", "changeset", "version"])
      .withExec([
        ..."pnpm exec biome check --write --no-errors-on-unmatched .".split(
          " ",
        ),
      ]);
  }

  private async versionOf(manifest: { contents(): Promise<string> }) {
    return (JSON.parse(await manifest.contents()) as { version: string })
      .version;
  }

  /** The latest section of the changelog, without its heading. */
  private async notes(container: Container): Promise<string> {
    const changelog = await container.file("CHANGELOG.md").contents();
    const [, latest = ""] = changelog.split(/^## /m);
    return latest.slice(latest.indexOf("\n")).trim();
  }

  private async push(
    versioned: Container,
    repository: string,
    token: Secret,
    version: string,
    references: string[],
  ): Promise<void> {
    const author = "github-actions[bot]";
    await versioned
      .withExec(["git", "config", "--global", "user.name", author])
      .withExec([
        ..."git config --global user.email".split(" "),
        `41898282+${author}@users.noreply.github.com`,
      ])
      .withExec(["git", "add", "--all", "--", ...VERSION_FILES])
      .withExec(["git", "commit", "-m", `chore(release): v${version}`])
      .withSecretVariable("TOKEN", token)
      .withExec([
        "sh",
        "-c",
        'git push --atomic "https://x-access-token:$TOKEN@github.com/$0" "$@"',
        repository,
        ...references,
      ])
      .sync();
  }

  private async publish(
    repository: string,
    image: string,
    username: string,
    password: Secret,
    version: string,
    tags: string[],
  ): Promise<void> {
    const container = this.image()
      .withLabel(
        "org.opencontainers.image.source",
        `https://github.com/${repository}`,
      )
      .withLabel("org.opencontainers.image.version", version)
      .withRegistryAuth(image, username, password);
    for (const tag of tags) {
      await container.publish(`${image}:${tag}`);
    }
  }
}
