import {
  type Container,
  type Directory,
  type Secret,
  type Workspace,
} from "@dagger.io/core";
import { check, func, object } from "@dagger.io/module";

import { GitHub } from "./github.js";
import { releasePage } from "./release-page.js";

/** A version being tried, with its candidates. */
const RELEASE_BRANCH = /^(release|hotfix)\//;
/** A version ready for main, which nothing changes any more. */
const FINAL_BRANCH = /^final\//;
const MEDIA_TOOLS = ["ffmpeg", "libheif-examples"];
/** The application, the API and the site, which share one version. */
const VERSIONED = [".", "apps/api", "apps/web"];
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
    const manifest = this.source.file("apps/e2e/package.json");
    const { devDependencies } = JSON.parse(await manifest.contents()) as {
      devDependencies: Record<string, string>;
    };
    const browsers = this.tools(...MEDIA_TOOLS).withExec([
      ..."pnpm dlx".split(" "),
      `playwright@${devDependencies["@playwright/test"]}`,
      ..."install --with-deps chromium webkit".split(" "),
    ]);
    await this.moon(this.withWorkspace(browsers), "e2e:e2e").sync();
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
      if (!FINAL_BRANCH.test(head)) {
        throw new Error(
          RELEASE_BRANCH.test(head)
            ? "Cette version est encore une candidate. « Finalize release » prépare la pull request à fusionner."
            : "main ne reçoit que les branches final/*, créées par « Finalize release ».",
        );
      }
      return;
    }
    if (FINAL_BRANCH.test(target)) {
      throw new Error("Cette version est finalisée : plus rien ne s’y ajoute.");
    }
    if (RELEASE_BRANCH.test(target)) {
      await this.refuseNovelties(repository, base);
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
        "Cette branche apporte des nouveautés de develop, qui attendent la version suivante. Un correctif part de la branche de la release.",
      );
    }
  }

  /**
   * Runs one step of a release:
   * - start, on develop: creates the release branch and its first candidate;
   * - publish, on release/* or hotfix/*: publishes the next candidate;
   * - finalize: turns the release in progress into a final/* branch;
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
    if (step === "publish" && FINAL_BRANCH.test(branch)) {
      return this.proposeFinal(target, branch, await this.notes(this.source));
    }
    if (step === "publish" && branch === "main") {
      return this.publishFinal(target);
    }
    if (step === "finalize") {
      return RELEASE_BRANCH.test(branch)
        ? this.finalize(target, branch)
        : this.finalizeInProgress(target.github);
    }
    throw new Error(`L’étape ${step} ne se lance pas sur ${branch}.`);
  }

  private async start(target: Target): Promise<string> {
    const { github } = target;
    const [current] = [
      ...(await github.branches("release/")),
      ...(await github.branches("final/")),
    ];
    if (current !== undefined) {
      throw new Error(
        `Une release est déjà en cours sur ${current}. La terminer, ou supprimer cette branche pour l’abandonner.`,
      );
    }
    const planned = await this.plan();
    if (planned.changes === "") {
      return "Rien à sortir : aucun changeset n’annonce de changement pour les utilisateurs.";
    }
    if (
      (await github.tags(`v${planned.version}`)).includes(`v${planned.version}`)
    ) {
      throw new Error(
        `v${planned.version} est déjà sortie : fusionner d’abord main dans develop.`,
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
        `${branch} ne peut pas devenir ${version} : ses changesets annoncent plus que prévu. Rien n’est publié.`,
      );
    }
    if (changes === "") {
      return "Rien à publier : aucun changeset n’annonce de changement pour les utilisateurs.";
    }
    const last = await this.lastCandidate(github, version);
    const isNew =
      last === null || (await github.releaseNotes(last.tag)) !== changes;
    const candidate = `${version}-rc.${(last?.number ?? -1) + (isNew ? 1 : 0)}`;
    if (isNew) {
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
      ? `Candidate v${candidate} publiée depuis ${branch}.`
      : `Pas de nouvelle candidate : aucun changement pour les utilisateurs depuis v${candidate}.`;
    return `${result}\n\nSuivi de la release : ${html_url}`;
  }

  /** Finds the release in progress, so that nobody has to choose its branch. */
  private async finalizeInProgress(github: GitHub): Promise<string> {
    const branches = [
      ...(await github.branches("release/")),
      ...(await github.branches("hotfix/")),
    ];
    const [branch] = branches;
    if (branch === undefined) {
      throw new Error(
        "Aucune release en cours. « Start release » en commence une.",
      );
    }
    if (branches.length > 1) {
      throw new Error(
        `Plusieurs releases en cours : relancer en choisissant la branche parmi ${branches.join(", ")}.`,
      );
    }
    await github.runWorkflow("release-finalize.yml", branch);
    return `Finalisation lancée sur ${branch}. Le résultat est dans une autre exécution de ce workflow.`;
  }

  /** Replaces the release branch, so that nothing can be merged into it. */
  private async finalize(target: Target, branch: string): Promise<string> {
    const { github, repository, token } = target;
    const { version, changes, container } = await this.plan();
    const last = await this.lastCandidate(github, version);
    if (last === null || (await github.releaseNotes(last.tag)) !== changes) {
      throw new Error(
        `La dernière version de ${branch} n’a pas de candidate : attendre « Publish release », ou le relancer s’il a échoué.`,
      );
    }
    const final = `final/${version}`;
    await this.push(container, repository, token, version, [
      `HEAD:refs/heads/${final}`,
      `:refs/heads/${branch}`,
    ]);
    // GitHub starts no workflow for what a workflow pushes, except this one.
    await github.runWorkflow("ci.yml", final);
    return this.proposeFinal(target, final, changes);
  }

  private async proposeFinal(
    { github, repository, image }: Target,
    branch: string,
    changes: string,
  ): Promise<string> {
    const version = branch.replace(FINAL_BRANCH, "");
    const { html_url } = await github.propose(
      branch,
      "main",
      releasePage({ repository, branch, version, image, changes }),
    );
    return `v${version} est prête. Il reste à fusionner la pull request : ${html_url}`;
  }

  private async publishFinal({ github, publish }: Target): Promise<string> {
    const version = await this.versionOf(this.source.file("package.json"));
    const pending = await this.source.glob(".changeset/**/*.md");
    const tag = `v${version}`;
    if (version.includes("-") || pending.length > 0) {
      return `${version} n’est pas une version finale : rien à publier.`;
    }
    const isReleased = (await github.tags(tag)).includes(tag);
    if (!isReleased) {
      const minor = version.split(".").slice(0, 2).join(".");
      await publish(this.source, version, [version, minor, "latest"]);
      await github.createRelease(
        tag,
        await this.notes(this.source),
        false,
        await this.commit(),
      );
      await github.runWorkflow("ci.yml", "main");
    }
    const state = `${tag} est ${isReleased ? "déjà " : ""}publiée.`;
    if (await github.contains("develop", "main")) {
      return state;
    }
    const back = await github.propose("main", "develop", {
      title: `chore(release): bring ${tag} back to develop`,
      body: "Ramène la version et son journal dans `develop`.",
      draft: false,
    });
    return (await github.mergeWhenReady(back))
      ? `${state}\n\nmain reviendra dans develop dès que la CI sera verte : ${back.html_url}`
      : `${state}\n\nIl reste à ramener main dans develop : ${back.html_url}`;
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

  private withWorkspace(tools: Container): Container {
    return tools.withDirectory("/app", this.workspace().directory("/app"));
  }

  private moon(container: Container, task: string): Container {
    return container.withExec(["pnpm", "exec", "moon", "run", task]);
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
      .withExec(["git", "add", "--all", "--", ".changeset", ...VERSION_FILES])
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
