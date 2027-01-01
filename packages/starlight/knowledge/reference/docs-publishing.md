---
type: "Reference"
title: "DocsPublishing"
description: "The DocsPublishing projen component deploys a Starlight site to GitHub Pages after every release and on demand."
tags:
  - "projen"
  - "component"
  - "github-pages"
  - "documentation"
  - "release"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-starlight"
    title: "@jttc/projen-starlight on npm"
  - id: "github-pages"
    resource: "https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site"
    title: "GitHub Pages: configuring a publishing source"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2026-12-28T06:46:02Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
---
# DocsPublishing

`DocsPublishing` deploys a [StarlightDocsProject](starlight-docs-project.md) to GitHub Pages after every release, and its `docs` workflow deploys the site of any tag or branch on demand.[^readme] It takes any release that implements `IReleaseLifecycle` of `@jttc/projen-release`: a release of the whole repository or of one package.[^readme]

```ts
new DocsPublishing(root, {
  docs,
  release,
  pnpmVersion: '11.9.0',
  nodeVersion: '24',
  prepareSteps: [{ name: 'Build the CLI', run: 'pnpm exec projen build' }],
});
```

The job checks out the tag, installs the workspace, runs `prepareSteps`, builds the site with the `GITHUB_TOKEN` of the job, which changelogs read the releases with, and deploys it with the GitHub Pages actions.[^readme] GitHub Pages must deploy from GitHub Actions.[^github-pages]

| Option | Default | What it sets |
|---|---|---|
| `docs` | required | The documentation site |
| `release` | required | The release after which the site of the new tag is deployed |
| `pnpmVersion` | required | pnpm version of the jobs |
| `nodeVersion` | required | Node.js version of the jobs, which must satisfy Astro |
| `prepareSteps` | `[]` | Steps between the installation and the build of the site |
| `workflowName` | `"docs"` | Name of the on-demand workflow and of the jobs |

[^readme]: [@jttc/projen-starlight on npm](https://www.npmjs.com/package/@jttc/projen-starlight)
[^github-pages]: [GitHub Pages: configuring a publishing source](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
