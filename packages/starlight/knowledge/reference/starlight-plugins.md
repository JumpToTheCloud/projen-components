---
type: "Reference"
title: "Starlight plugins"
description: "The Starlight plugins that @jttc/projen-starlight has ready to add to a StarlightDocsProject, and how to add any other plugin."
tags:
  - "starlight"
  - "plugin"
  - "changelog"
  - "blog"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-starlight"
    title: "@jttc/projen-starlight on npm"
  - id: "changelogs"
    resource: "https://starlight-changelogs.netlify.app/providers/github/"
    title: "starlight-changelogs: GitHub provider"
  - id: "blog"
    resource: "https://github.com/HiDeoo/starlight-blog"
    title: "starlight-blog"
  - id: "llms-txt"
    resource: "https://github.com/delucis/starlight-llms-txt"
    title: "starlight-llms-txt"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2026-12-28T06:46:02Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
---
# Starlight plugins

`addPlugin(plugin)` of a [StarlightDocsProject](starlight-docs-project.md) installs a plugin and adds it to the generated configuration, with its imports, sidebar items, content collections and schema.[^readme] Any plugin is an object that implements `IStarlightPlugin`; the package has these ready to add:[^readme]

| Plugin | What it adds |
|---|---|
| `new StarlightBlog({ title })` | A blog whose posts are the pages of `src/content/docs/blog/`[^blog] |
| `new StarlightLlmsTxt()` | `llms.txt`, `llms-full.txt` and `llms-small.txt` with the content of the site for AI agents[^llms-txt] |
| `new StarlightChangelogs([...])` | Changelog pages generated from the GitHub releases of one or more repositories[^changelogs] |
| `new StarlightLinksValidator(options)` | The links validator with options such as `exclude`, for a site created with `linksValidator: false` |

Only one plugin of a site can extend the schema of its pages.[^readme]

## Changelogs

```ts
docs.addPlugin(
  new StarlightChangelogs([
    {
      base: 'changelog/vitest',
      owner: 'example',
      repo: 'components',
      tagPrefix: 'vitest@',
      sidebar: { label: 'Vitest releases', type: ChangelogSidebarLink.ALL },
    },
  ])
);
```

Each changelog reads the releases with the token of the `GITHUB_TOKEN` environment variable when it is set, which raises the rate limit of the GitHub API.[^readme][^changelogs] `tagPrefix` keeps only the releases whose title starts with it and removes it, for the releases of one package of a monorepo.[^readme] `sidebar` adds a link to every version (`ALL`), the latest one (`LATEST`) or the most recent ones (`RECENT`).[^changelogs]

[^readme]: [@jttc/projen-starlight on npm](https://www.npmjs.com/package/@jttc/projen-starlight)
[^changelogs]: [starlight-changelogs: GitHub provider](https://starlight-changelogs.netlify.app/providers/github/)
[^blog]: [starlight-blog](https://github.com/HiDeoo/starlight-blog)
[^llms-txt]: [starlight-llms-txt](https://github.com/delucis/starlight-llms-txt)
