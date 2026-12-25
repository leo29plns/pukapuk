export interface PullRequest {
  number: number;
  node_id: string;
  html_url: string;
}

interface Page {
  title: string;
  body: string;
  /** GitHub does not merge a draft. */
  draft: boolean;
}

/** The few GitHub operations a release needs. */
export class GitHub {
  constructor(
    private readonly repository: string,
    private readonly token: string,
  ) {}

  /** Names of the branches that start with a prefix. */
  branches(prefix: string): Promise<string[]> {
    return this.references("heads", prefix);
  }

  /** Names of the tags that start with a prefix. */
  tags(prefix: string): Promise<string[]> {
    return this.references("tags", prefix);
  }

  private async references(kind: string, prefix: string): Promise<string[]> {
    const response = await this.request(
      "GET",
      `git/matching-refs/${kind}/${prefix}`,
    );
    await this.expectSuccess(response);
    return ((await response.json()) as { ref: string }[]).map(({ ref }) =>
      ref.replace(`refs/${kind}/`, ""),
    );
  }

  async createBranch(name: string, commit: string): Promise<void> {
    await this.expectSuccess(
      await this.request("POST", "git/refs", {
        ref: `refs/heads/${name}`,
        sha: commit,
      }),
    );
  }

  /** Whether a branch already has everything another one has. */
  async contains(branch: string, other: string): Promise<boolean> {
    const response = await this.request("GET", `compare/${branch}...${other}`);
    await this.expectSuccess(response);
    return ((await response.json()) as { ahead_by: number }).ahead_by === 0;
  }

  /** @param commit where to create the tag when it does not exist yet. */
  async createRelease(
    tag: string,
    body: string,
    prerelease: boolean,
    commit: string,
  ): Promise<void> {
    await this.expectSuccess(
      await this.request("POST", "releases", {
        tag_name: tag,
        name: tag,
        body,
        prerelease,
        target_commitish: commit,
      }),
    );
  }

  async releaseNotes(tag: string): Promise<string> {
    const response = await this.request("GET", `releases/tags/${tag}`);
    await this.expectSuccess(response);
    const { body } = (await response.json()) as { body: string | null };
    return (body ?? "").replaceAll("\r\n", "\n").trim();
  }

  /** Opens a pull request, or updates the text of the one already open. */
  async propose(head: string, base: string, page: Page): Promise<PullRequest> {
    const [owner] = this.repository.split("/");
    const search = await this.request(
      "GET",
      `pulls?state=open&base=${base}&head=${owner}:${head}`,
    );
    await this.expectSuccess(search);
    const [existing] = (await search.json()) as PullRequest[];
    const response =
      existing === undefined
        ? await this.request("POST", "pulls", { head, base, ...page })
        : await this.request("PATCH", `pulls/${existing.number}`, {
            title: page.title,
            body: page.body,
          });
    if (response.status === 403) {
      throw new Error(
        `GitHub interdit aux workflows d’ouvrir une pull request. Cocher « Allow GitHub Actions to create and approve pull requests » dans https://github.com/${this.repository}/settings/actions, puis lancer « Publish release » sur la branche ${head}.`,
      );
    }
    await this.expectSuccess(response);
    return (await response.json()) as PullRequest;
  }

  /**
   * Asks GitHub to merge a pull request once its checks pass.
   *
   * @returns false when it refuses: the branches conflict, or the repository
   * has no auto-merge.
   */
  async mergeWhenReady({ node_id }: PullRequest): Promise<boolean> {
    const response = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: this.headers,
      body: JSON.stringify({
        query:
          "mutation ($id: ID!) { enablePullRequestAutoMerge(input: { pullRequestId: $id, mergeMethod: MERGE }) { clientMutationId } }",
        variables: { id: node_id },
      }),
    });
    await this.expectSuccess(response);
    const { errors } = (await response.json()) as { errors?: unknown };
    return errors === undefined;
  }

  async runWorkflow(file: string, ref: string): Promise<void> {
    await this.expectSuccess(
      await this.request("POST", `actions/workflows/${file}/dispatches`, {
        ref,
      }),
    );
  }

  private get headers(): Record<string, string> {
    return {
      accept: "application/vnd.github+json",
      authorization: `Bearer ${this.token}`,
    };
  }

  private request(
    method: string,
    path: string,
    body?: Record<string, unknown>,
  ): Promise<Response> {
    return fetch(`https://api.github.com/repos/${this.repository}/${path}`, {
      method,
      headers: this.headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  private async expectSuccess(response: Response): Promise<void> {
    if (!response.ok) {
      throw new Error(
        `GitHub answered ${response.status}: ${await response.text()}`,
      );
    }
  }
}
