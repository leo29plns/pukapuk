import {
  type Container,
  type Directory,
  type Secret,
  type Workspace,
} from "@dagger.io/core";
import { check, func, object } from "@dagger.io/module";

import { GitHub } from "./github.js";
import { releasePage } from "./release-page.js";

/** A version being tried, then ready for main once it is finalized. */
const RELEASE_BRANCH = /^(release|hotfix)\//;
const MEDIA_TOOLS = ["ffmpeg", "libheif-examples"];
/** The application, the API and the site, which share one version. */
const VERSIONED = [".", "apps/api", "apps/web"];
const SCREENSHOTS = "apps/e2e/visual/references";
const VERSION_FILES = VERSIONED.flatMap((path) => [
  `${path}/package.json`,
  `${path}/CHANGELOG.md`,
]);

type Publish = (
  source: Directory,
  version: string,
  tags: string[],
) => Promise<void>;

/** What the changesets of the sources lead to. */
interface Planned {
  version: string;
  /** Changes since the last version, as a Markdown list. */
  changes: string;
  /** Workspace with the new versions and changelogs. */
  container: Container;
}

interface Target {
  github: GitHub;
  repository: string;
  image: string;
  token: Secret;
  publish: Publish;
}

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
    const tools = this.tools(...MEDIA_TOOLS);
    await this.moon(this.withWorkspace(tools), ":test").sync();
  }

  /** Browser journeys on the production build. */
  @func()
  @check()
  async e2e(): Promise<void> {
    await this.moon(await this.browsers(), "e2e:e2e").sync();
  }

  /** Behavior of the components, in their stories. */
  @func()
  @check()
  async stories(): Promise<void> {
    await this.moon(await this.browsers(), "ui:test-stories").sync();
  }

  /** Compares the components and the pages with their reference images. */
  @func()
  @check()
  async visual(): Promise<void> {
    await this.moon(await this.browsers(), "e2e:visual").sync();
  }

  /** The reference images, as the sources now draw them. */
  @func()
  async screenshots(): Promise<Directory> {
    const container = (await this.browsers()).withoutDirectory(SCREENSHOTS);
    return this.moon(
      container,
      "e2e:visual",
      "--",
      "--update-snapshots",
    ).directory(SCREENSHOTS);
  }

  /** Commits the new reference images to a branch, then checks it. */
  @func({ cache: "never" })
  async updateScreenshots(
    branch: string,
    /** GitHub repository, as owner/name. */
    repository: string,
    token: Secret,
  ): Promise<string> {
    const updated = this.repository()
      .withoutDirectory(SCREENSHOTS)
      .withDirectory(SCREENSHOTS, await this.screenshots());
    const changes = await updated
      .withExec(["git", "status", "--porcelain", "--", SCREENSHOTS])
      .stdout();
    if (changes.trim() === "") {
      return "The reference images are already up to date.";
    }
    await this.push(updated, repository, token, branch, {
      message: "test: update the reference images",
      files: [SCREENSHOTS],
    });
    // GitHub does not check by itself what a workflow pushes.
    const github = new GitHub(repository, await token.plaintext());
    await github.runWorkflow("ci.yml", branch);
    return `Reference images updated on ${branch}:\n\n\`\`\`\n${changes.trim()}\n\`\`\``;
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
    return this.buildImage(this.source);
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

  /** Every check, two at a time: the machines of GitHub are small. */
  @func()
  async ci(): Promise<void> {
    await Promise.all([this.lint(), this.typecheck()]);
    await Promise.all([this.test(), this.build()]);
    await Promise.all([this.imageStarts(), this.e2e()]);
    await Promise.all([this.stories(), this.visual()]);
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
    const target = base.replace(/^origin\//, "");
    if (target === "main") {
      if (!RELEASE_BRANCH.test(head)) {
        throw new Error("main only takes release/* and hotfix/* branches.");
      }
      if (await this.hasChangesets()) {
        throw new Error(
          'This version is still a candidate. "Finalize release" makes it ready to merge.',
        );
      }
      return;
    }
    if (RELEASE_BRANCH.test(target)) {
      await this.refuseFinal(repository, base);
      await this.refuseNovelties(repository, base);
    }
    // The commits of a release were checked when they entered develop.
    if (head === "main") {
      return;
    }
    await repository
      .withExec(["pnpm", "exec", "commitlint", "--from", base, "--to", "HEAD"])
      .sync();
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

  /** Nothing can be added to a version once "Finalize release" has written it. */
  private async refuseFinal(
    repository: Container,
    base: string,
  ): Promise<void> {
    const versionAt = async (reference: string) => {
      const manifest = await repository
        .withExec(["sh", "-c", `git show "$(${reference}):package.json"`, base])
        .stdout();
      return (JSON.parse(manifest) as { version: string }).version;
    };
    const [current, released] = await Promise.all([
      versionAt('git rev-parse "$0"'),
      versionAt('git merge-base "$0" origin/main'),
    ]);
    if (current !== released) {
      throw new Error(
        `v${current} is final: nothing can be added to it. Start from develop for the next version.`,
      );
    }
  }

  /** A release only takes fixes, not what develop got since it started. */
  private async refuseNovelties(
    repository: Container,
    base: string,
  ): Promise<void> {
    const novelties = await repository
      .withExec([
        "sh",
        "-c",
        'git rev-list "$0..$(git merge-base HEAD origin/develop)"',
        base,
      ])
      .stdout();
    if (novelties.trim() !== "") {
      throw new Error(
        "This branch brings novelties of develop, which wait for the next version. Start a fix from the release branch.",
      );
    }
  }

  /**
   * Runs one step of a release:
   * - start, on develop: creates the release branch and its first candidate;
   * - publish, on release/* or hotfix/*: publishes the next candidate;
   * - finalize: writes the final version in the release in progress;
   * - publish, on main: publishes the final version.
   */
  @func({ cache: "never" })
  async release(
    /** Either start, publish or finalize. */
    step: string,
    branch: string,
    /** GitHub repository, as owner/name. */
    repository: string,
    /** Image address without its tag. */
    image: string,
    username: string,
    password: Secret,
    token: Secret,
  ): Promise<string> {
    const target: Target = {
      github: new GitHub(repository, await token.plaintext()),
      repository,
      image,
      token,
      publish: (source, version, tags) =>
        this.publish(
          source,
          repository,
          image,
          username,
          password,
          version,
          tags,
        ),
    };
    if (step === "start" && branch === "develop") {
      return this.start(target);
    }
    if (step === "publish" && RELEASE_BRANCH.test(branch)) {
      return this.publishCandidate(target, branch, await this.plan());
    }
    if (step === "publish" && branch === "main") {
      return this.publishFinal(target);
    }
    if (step === "finalize") {
      return RELEASE_BRANCH.test(branch)
        ? this.finalize(target, branch)
        : this.finalizeInProgress(target.github);
    }
    throw new Error(`The ${step} step does not run on ${branch}.`);
  }

  private async start(target: Target): Promise<string> {
    const { github } = target;
    const [current] = await github.branches("release/");
    if (current !== undefined) {
      throw new Error(
        `A release is already in progress on ${current}. Finish it, or delete this branch to give it up.`,
      );
    }
    const planned = await this.plan();
    if (planned.changes === "") {
      return "Nothing to release: no changeset describes a change for the users.";
    }
    if (
      (await github.tags(`v${planned.version}`)).includes(`v${planned.version}`)
    ) {
      throw new Error(
        `v${planned.version} is already released: merge main into develop first.`,
      );
    }
    const branch = `release/${planned.version}`;
    await github.createBranch(branch, await this.commit());
    return this.publishCandidate(target, branch, planned);
  }

  /** Tags the branch itself, which only changes with pull requests. */
  private async publishCandidate(
    target: Target,
    branch: string,
    { version, changes }: Planned,
  ): Promise<string> {
    const { github, repository, image, publish } = target;
    if (branch.startsWith("release/") && branch !== `release/${version}`) {
      throw new Error(
        `${branch} cannot become ${version}: its changesets announce more than planned. Nothing is published.`,
      );
    }
    if (changes === "") {
      return (await this.isFinal(github, version))
        ? this.proposeFinal(
            target,
            branch,
            version,
            await this.notes(this.source),
          )
        : "Nothing to publish: no changeset describes a change for the users.";
    }
    const last = await this.lastCandidate(github, version);
    const isNew =
      last === null || (await github.releaseNotes(last.tag)) !== changes;
    const candidate = `${version}-rc.${(last?.number ?? -1) + (isNew ? 1 : 0)}`;
    if (isNew) {
      await this.ci();
      await publish(await this.withVersion(candidate), candidate, [
        candidate,
        "rc",
      ]);
      await github.createRelease(
        `v${candidate}`,
        changes,
        true,
        await this.commit(),
      );
    }
    const { html_url } = await github.propose(
      branch,
      "main",
      releasePage({ repository, branch, version: candidate, image, changes }),
    );
    const result = isNew
      ? `Published candidate v${candidate} from ${branch}.`
      : `No new candidate: nothing changed for the users since v${candidate}.`;
    return `${result}\n\nFollow the release: ${html_url}`;
  }

  /** Finds the release in progress, so that nobody has to choose its branch. */
  private async finalizeInProgress(github: GitHub): Promise<string> {
    const branches = [
      ...(await github.branches("release/")),
      ...(await github.branches("hotfix/")),
    ];
    const [branch] = branches;
    if (branch === undefined) {
      throw new Error('No release in progress. "Start release" begins one.');
    }
    if (branches.length > 1) {
      throw new Error(
        `Several releases in progress: run again on one of these branches: ${branches.join(", ")}.`,
      );
    }
    await github.runWorkflow("release-finalize.yml", branch);
    return `Finalizing ${branch}. The result is in another run of this workflow.`;
  }

  /** Whether the sources have a version that is ready but not released yet. */
  private async isFinal(github: GitHub, version: string): Promise<boolean> {
    const tag = `v${version}`;
    return (
      !(await this.hasChangesets()) && !(await github.tags(tag)).includes(tag)
    );
  }

  private async hasChangesets(): Promise<boolean> {
    return (await this.source.glob(".changeset/**/*.md")).length > 0;
  }

  /** Writes the version in the release branch, which then takes nothing else. */
  private async finalize(target: Target, branch: string): Promise<string> {
    const { github, repository, token } = target;
    const planned = await this.plan();
    const { version, changes, container } = planned;
    if (changes === "") {
      return this.publishCandidate(target, branch, planned);
    }
    const last = await this.lastCandidate(github, version);
    if (last === null || (await github.releaseNotes(last.tag)) !== changes) {
      throw new Error(
        `The latest state of ${branch} has no candidate: wait for "Publish release", or run it again if it failed.`,
      );
    }
    await this.push(container, repository, token, branch, {
      message: `chore(release): v${version}`,
      files: [".changeset", ...VERSION_FILES],
    });
    return this.proposeFinal(target, branch, version, changes);
  }

  private async proposeFinal(
    { github, repository, image }: Target,
    branch: string,
    version: string,
    changes: string,
  ): Promise<string> {
    const { html_url } = await github.propose(
      branch,
      "main",
      releasePage({ repository, branch, version, image, changes }),
    );
    return `v${version} is ready. Merge its pull request: ${html_url}`;
  }

  private async publishFinal({ github, publish }: Target): Promise<string> {
    const version = await this.versionOf(this.source.file("package.json"));
    const tag = `v${version}`;
    if (version.includes("-") || (await this.hasChangesets())) {
      return `${version} is not a final version: nothing to publish.`;
    }
    const isReleased = (await github.tags(tag)).includes(tag);
    if (!isReleased) {
      await this.ci();
      const minor = version.split(".").slice(0, 2).join(".");
      await publish(this.source, version, [version, minor, "latest"]);
      await github.createRelease(
        tag,
        await this.notes(this.source),
        false,
        await this.commit(),
      );
    }
    const state = `${tag} is ${isReleased ? "already " : ""}published.`;
    if (await github.contains("develop", "main")) {
      return state;
    }
    const back = await github.propose("main", "develop", {
      title: `chore(release): bring ${tag} back to develop`,
      body: "Brings the version and its changelog back to `develop`.\n\nClick on `Approve workflows to run` below: GitHub asks for it because a workflow opened this pull request. It then merges by itself once the `CI` check passes.",
      draft: false,
    });
    return (await github.mergeWhenReady(back))
      ? `${state}\n\nApprove the workflows of this pull request, and main comes back to develop: ${back.html_url}`
      : `${state}\n\nMerge main back into develop: ${back.html_url}`;
  }

  /** Every dependency and build, exactly as the image has them. */
  private workspace(): Container {
    return this.source.dockerBuild({
      dockerfile: "Containerfile",
      target: "build",
    });
  }

  /** Does not depend on the sources, so that a commit reuses it. */
  private tools(...packages: string[]): Container {
    return this.source
      .dockerBuild({ dockerfile: "Containerfile", target: "base" })
      .withExec(["apt-get", "update"])
      .withExec([
        ..."apt-get install -y --no-install-recommends".split(" "),
        ...packages,
      ]);
  }

  /** The workspace with the browsers that its Playwright drives. */
  private async browsers(): Promise<Container> {
    const manifest = this.source.file("apps/e2e/package.json");
    const { devDependencies } = JSON.parse(await manifest.contents()) as {
      devDependencies: Record<string, string>;
    };
    const tools = this.tools(...MEDIA_TOOLS).withExec([
      ..."pnpm dlx".split(" "),
      `playwright@${devDependencies["@playwright/test"]}`,
      ..."install --with-deps chromium webkit".split(" "),
    ]);
    return this.withWorkspace(tools);
  }

  private withWorkspace(tools: Container): Container {
    return tools.withDirectory("/app", this.workspace().directory("/app"));
  }

  private moon(container: Container, ...task: string[]): Container {
    return container.withExec(["pnpm", "exec", "moon", "run", ...task]);
  }

  /** The workspace with its Git history. */
  private repository(): Container {
    return this.withWorkspace(this.tools("git"))
      .withDirectory(".git", this.history)
      .withExec(["git", "config", "--global", "safe.directory", "*"]);
  }

  /** Applies the changesets, without changing the sources. */
  private async plan(): Promise<Planned> {
    const container = this.repository()
      .withExec(["pnpm", "exec", "changeset", "version"])
      .withExec([
        ..."pnpm exec biome check --write --no-errors-on-unmatched .".split(
          " ",
        ),
      ]);
    const version = await this.versionOf(container.file("package.json"));
    const current = await this.versionOf(this.source.file("package.json"));
    return {
      container,
      version,
      changes: version === current ? "" : await this.notes(container),
    };
  }

  private async lastCandidate(
    github: GitHub,
    version: string,
  ): Promise<{ tag: string; number: number } | null> {
    const prefix = `v${version}-rc.`;
    const [last] = (await github.tags(prefix))
      .map((tag) => ({ tag, number: Number(tag.slice(prefix.length)) }))
      .sort((one, other) => other.number - one.number);
    return last ?? null;
  }

  /** The sources, as if they had this version. */
  private async withVersion(version: string): Promise<Directory> {
    let source = this.source;
    for (const path of VERSIONED.map((name) => `${name}/package.json`)) {
      const manifest = JSON.parse(await source.file(path).contents()) as object;
      source = source.withNewFile(
        path,
        `${JSON.stringify({ ...manifest, version }, null, 2)}\n`,
      );
    }
    return source;
  }

  private async commit(): Promise<string> {
    const commit = await this.repository()
      .withExec(["git", "rev-parse", "HEAD"])
      .stdout();
    return commit.trim();
  }

  private async versionOf(manifest: { contents(): Promise<string> }) {
    return (JSON.parse(await manifest.contents()) as { version: string })
      .version;
  }

  /** What changed in the latest version, once per text. */
  private async notes(files: Pick<Directory, "file">): Promise<string> {
    const changes = await Promise.all(
      VERSIONED.map(async (path) => {
        const file = files.file(`${path}/CHANGELOG.md`);
        const [, latest = ""] = (await file.contents()).split(/^## /m);
        return latest.split("\n").filter((line) => line.startsWith("- "));
      }),
    );
    return [...new Set(changes.flat())].join("\n");
  }

  private async push(
    changed: Container,
    repository: string,
    token: Secret,
    branch: string,
    { message, files }: { message: string; files: string[] },
  ): Promise<void> {
    const author = "github-actions[bot]";
    await changed
      .withExec(["git", "config", "--global", "user.name", author])
      .withExec([
        ..."git config --global user.email".split(" "),
        `41898282+${author}@users.noreply.github.com`,
      ])
      .withExec(["git", "add", "--all", "--", ...files])
      .withExec(["git", "commit", "-m", message])
      .withSecretVariable("TOKEN", token)
      .withExec([
        "sh",
        "-c",
        'git push "https://x-access-token:$TOKEN@github.com/$0" "HEAD:refs/heads/$1"',
        repository,
        branch,
      ])
      .sync();
  }

  private buildImage(source: Directory): Container {
    return source.dockerBuild({ dockerfile: "Containerfile" });
  }

  private async publish(
    source: Directory,
    repository: string,
    image: string,
    username: string,
    password: Secret,
    version: string,
    tags: string[],
  ): Promise<void> {
    const container = this.buildImage(source)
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
