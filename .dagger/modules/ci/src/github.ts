/** The few GitHub operations a release needs. */
export class GitHub {
  constructor(
    private readonly repository: string,
    private readonly token: string,
  ) {}

  hasTag(tag: string): Promise<boolean> {
    return this.hasReference(`tags/${tag}`);
  }

  hasBranch(branch: string): Promise<boolean> {
    return this.hasReference(`heads/${branch}`);
  }

  private async hasReference(name: string): Promise<boolean> {
    const response = await this.request("GET", `git/ref/${name}`);
    if (response.status === 404) {
      return false;
    }
    await this.expectSuccess(response);
    return true;
  }

  /** @param commit where to create the tag when it does not exist yet. */
  async createRelease(
    tag: string,
    body: string,
    prerelease: boolean,
    commit?: string,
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

  /**
   * @returns the address of the pull request, or the page that creates it when
   * the repository does not let workflows open one.
   */
  async openPullRequest(
    head: string,
    base: string,
    title: string,
  ): Promise<string> {
    const response = await this.request("POST", "pulls", { head, base, title });
    if (response.ok) {
      return ((await response.json()) as { html_url: string }).html_url;
    }
    // 403: not allowed. 422: already open, or nothing to merge.
    if (response.status === 403 || response.status === 422) {
      return `https://github.com/${this.repository}/compare/${base}...${head}`;
    }
    await this.expectSuccess(response);
    return "";
  }

  async runWorkflow(file: string, ref: string): Promise<void> {
    await this.expectSuccess(
      await this.request("POST", `actions/workflows/${file}/dispatches`, {
        ref,
      }),
    );
  }

  private request(
    method: string,
    path: string,
    body?: Record<string, unknown>,
  ): Promise<Response> {
    return fetch(`https://api.github.com/repos/${this.repository}/${path}`, {
      method,
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${this.token}`,
      },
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
