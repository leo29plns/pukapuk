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
        `**Candidate en cours :** [\`v${version}\`](${site}/releases/tag/v${version})`,
        `**Image à essayer :** \`${image}:${version}\``,
      ]
    : [`**La version \`${version}\` est prête à sortir.**`];
  const next = draft
    ? [
        `- Pour corriger : une pull request vers \`${branch}\`, avec un changeset. Sa fusion publie la candidate suivante. Les nouveautés de \`develop\` attendent la version d’après.`,
        `- Pour sortir la version : lancer [Finalize release](${site}/actions/workflows/release-finalize.yml). Une autre pull request, à fusionner, remplacera celle-ci.`,
        "",
        `Cette pull request ne sert qu’à suivre la release : elle reste en brouillon, et son contrôle \`CI\` peut être rouge.`,
      ]
    : [
        "- Attendre que le contrôle `CI` soit vert.",
        `- Fusionner : \`v${version}\` et son image sont publiées, puis \`main\` revient dans \`develop\`.`,
      ];
  return {
    title: `chore(release): v${version}`,
    draft,
    body: [
      state.join("\n"),
      `## Changements\n\n${changes || "Aucun changement pour les utilisateurs."}`,
      `## Prochaine étape\n\n${next.join("\n")}`,
    ].join("\n\n"),
  };
}
