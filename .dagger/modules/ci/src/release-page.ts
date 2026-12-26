interface Release {
  repository: string;
  branch: string;
  version: string;
  image: string;
  /** As a Markdown list. */
  changes: string;
}

/** Title and text of the pull request that follows a release up to main. */
export function releasePage(release: Release): {
  title: string;
  body: string;
  draft: boolean;
} {
  const { repository, branch, version, image, changes } = release;
  const draft = version.includes("-");
  const site = `https://github.com/${repository}`;
  const state = draft
    ? [
        `**Current candidate:** [\`v${version}\`](${site}/releases/tag/v${version})`,
        `**Image to try:** \`${image}:${version}\``,
      ]
    : [`**Version \`${version}\` is ready to release.**`];
  const next = draft
    ? [
        `- To fix something: open a pull request to \`${branch}\`, with a changeset. Merging it publishes the next candidate. The novelties of \`develop\` wait for the next version.`,
        `- To release: run [Finalize release](${site}/actions/workflows/release-finalize.yml). This pull request is then ready to merge.`,
        "",
        `Until then, this pull request stays a draft: its \`CI\` check does not matter.`,
      ]
    : [
        "- Click on `Approve workflows to run` below: GitHub asks for it because a workflow wrote this version.",
        "- Wait for the `CI` check to pass.",
        "- If this is still a draft, click on `Ready for review`.",
        `- Merge: \`v${version}\` and its image are published, then \`main\` comes back to \`develop\`.`,
      ];
  return {
    title: `chore(release): v${version}`,
    draft,
    body: [
      state.join("\n"),
      `## Changes\n\n${changes || "No change for the users."}`,
      `## Next step\n\n${next.join("\n")}`,
    ].join("\n\n"),
  };
}
