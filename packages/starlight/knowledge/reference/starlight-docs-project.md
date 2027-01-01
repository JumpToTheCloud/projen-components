---
type: "Reference"
title: "StarlightDocsProject"
description: "StarlightDocsProject is a private TypeScript workspace package with an Astro Starlight site whose configuration projen generates and that grows with plugins, head tags and prepare tasks."
tags:
  - "projen"
  - "project"
  - "starlight"
  - "astro"
  - "documentation"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-starlight"
    title: "@jttc/projen-starlight on npm"
  - id: "starlight"
    resource: "https://starlight.astro.build"
    title: "Starlight"
  - id: "links-validator"
    resource: "https://starlight-links-validator.vercel.app/"
    title: "starlight-links-validator"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2027-01-01T15:08:24Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
  - by: "human:antonio-marquez"
    at: "2027-01-01T14:43:57Z"
  - by: "human:antonio-marquez"
    at: "2027-01-01T15:17:57Z"
---
# StarlightDocsProject

`StarlightDocsProject` is a private TypeScript workspace package, in `docs/` by default, with a Starlight[^starlight] site. projen generates its `package.json`, `astro.config.mjs` and `src/content.config.ts`; the pages are Markdown written by hand in `src/content/docs/`.[^readme]

```ts
const docs = new StarlightDocsProject({
  parent: root,
  name: '@example/docs',
  title: 'Example',
  description: 'How to use Example.',
  site: 'https://example.dev',
  repository: 'https://github.com/example/example',
  sidebar: [{ label: 'Guides', directory: 'guides' }],
  minNodeVersion: '22.23.4',
});
```

## The basics

| Feature | What it gives |
|---|---|
| Site | `site` and `basePath`, without trailing slashes, in `astro.config.mjs` |
| Sidebar | One group per entry of `sidebar`, generated from the pages of its directory |
| Links | A GitHub link to `repository` and an edit link on every page to its file on the default branch |
| Broken links | `starlight-links-validator`[^links-validator] fails the build when an internal link or anchor does not resolve; `linksValidator: false` turns it off |
| Metadata | `cloudflareWebAnalyticsToken`, `googleSiteVerification` and `socialImage` add their tags to every page; without them the site loads nothing from third parties |
| Tasks | `site:build` (also run by `compile`), `dev`, `preview`, `site:prepare`, which runs before `site:build` and `dev`, and `site:post-build`, which runs after Astro builds the site |
| Tools | A TypeScript project: the tools of the site, such as the generator of a page, live in `tools/` with ESLint and tests, and `site:prepare` compiles them first; a site without tools only builds the site. `src/tsconfig.json` types the site apart from the tools, with the types Astro generates, so editors resolve `astro:content` |

Internal links are absolute paths from the root of the site, such as `/guides/start/`, with the base path in front when the site has one: the links validator rejects relative links.[^readme]

## Customization

| Method | What it does |
|---|---|
| `addPlugin(plugin)` | Installs a Starlight plugin and adds it to the configuration; see [Starlight plugins](starlight-plugins.md) |
| `addHeadTag(tag)` | Adds a tag to the `<head>` of every page |
| `addPrepareTask(task)` | Runs a task before the site is built or served, such as one that generates pages |
| `addPostBuildTask(task)` | Runs a task after Astro builds the site, such as one that checks the built pages |

The options of the project also accept those of a projen `TypeScriptProject`. `description` also describes its npm package, unless `packageDescription` gives the package its own description.[^readme]

[^readme]: [@jttc/projen-starlight on npm](https://www.npmjs.com/package/@jttc/projen-starlight)
[^starlight]: [Starlight](https://starlight.astro.build)
[^links-validator]: [starlight-links-validator](https://starlight-links-validator.vercel.app/)
