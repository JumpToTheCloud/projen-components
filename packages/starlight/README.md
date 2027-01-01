# @jttc/projen-starlight

[![OKF v0.3](https://img.shields.io/badge/OKF-v0.3-0A7EA4)](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/)
[![built with projen](https://img.shields.io/badge/built%20with-projen-ffd43b)](https://projen.io/)
[![projen component](https://img.shields.io/badge/projen-component-ffd43b)](https://projen.io/docs/concepts/components)

[![npm version](https://img.shields.io/npm/v/@jttc/projen-starlight?logo=npm)](https://www.npmjs.com/package/@jttc/projen-starlight)
[![Node.js version](https://img.shields.io/node/v/@jttc/projen-starlight?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![projen version](https://img.shields.io/npm/dependency-version/@jttc/projen-starlight/peer/projen)](https://projen.io/)
[![unpacked size](https://img.shields.io/npm/unpacked-size/@jttc/projen-starlight)](https://www.npmjs.com/package/@jttc/projen-starlight)
[![license](https://img.shields.io/github/license/JumpToTheCloud/projen-components)](https://github.com/JumpToTheCloud/projen-components/blob/main/LICENSE)

[![build](https://github.com/JumpToTheCloud/projen-components/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/JumpToTheCloud/projen-components/actions/workflows/build.yml)

[projen](https://projen.io) components that generate an [Astro Starlight](https://starlight.astro.build) documentation site and publish it to GitHub Pages. `StarlightDocsProject` has the basics of a site and grows with any Starlight plugin; `DocsPublishing` deploys the site after every release.

## Installation

Add the package to the development dependencies of your projen project and synthesize:

```ts
const project = new typescript.TypeScriptProject({
  // ...
  devDeps: ['@jttc/projen-starlight'],
});
```

projen and constructs are peer dependencies: the components run with the projen of your project.

## StarlightDocsProject

`StarlightDocsProject` is a private TypeScript workspace package, in `docs/` by default, with a Starlight site. projen generates its `package.json`, `astro.config.mjs` and `src/content.config.ts`; the pages are Markdown written by hand in `src/content/docs/`.

```ts
import { StarlightDocsProject } from '@jttc/projen-starlight';

const docs = new StarlightDocsProject({
  parent: root,
  name: '@example/docs',
  title: 'Example',
  description: 'How to use Example.',
  site: 'https://example.dev',
  repository: 'https://github.com/example/example',
  sidebar: [
    { label: 'Guides', directory: 'guides' },
    { label: 'Reference', directory: 'reference' },
  ],
  minNodeVersion: '22.23.4',
});
```

### The basics

| Feature | What it gives |
|---|---|
| Site | `site` and `basePath`, without trailing slashes, in `astro.config.mjs` |
| Package | A private npm package described by `description`, or by `packageDescription` when the package needs its own description |
| Sidebar | One group per entry of `sidebar`, generated from the pages of its directory |
| Links | A GitHub link to `repository` and an edit link on every page to its file on the default branch |
| Broken links | [`starlight-links-validator`](https://starlight-links-validator.vercel.app/) fails the build when an internal link or anchor does not resolve; set `linksValidator: false` to turn it off |
| Metadata | `cloudflareWebAnalyticsToken`, `googleSiteVerification` and `socialImage` add their tags to every page; without them the site loads nothing from third parties |
| Tasks | `site:build` (also run by `compile`), `dev`, `preview`, `site:prepare`, which runs before `site:build` and `dev`, and `site:post-build`, which runs after Astro builds the site |
| Tools | A TypeScript project: the tools of the site, such as the generator of a page, live in `tools/` with ESLint and tests, and `site:prepare` compiles them first; a site without tools only builds the site. `src/tsconfig.json` types the site apart from the tools, with the types Astro generates, so editors resolve `astro:content` |

Write internal links as absolute paths from the root of the site, such as `/guides/start/`, with the base path in front when the site has one: the links validator rejects relative links.

### Customization

| Method | What it does |
|---|---|
| `addPlugin(plugin)` | Installs a Starlight plugin and adds it to the configuration, with its imports, sidebar items, content collections and schema |
| `addHeadTag(tag)` | Adds a tag to the `<head>` of every page |
| `addPrepareTask(task)` | Runs a task before the site is built or served, such as one that generates pages |
| `addPostBuildTask(task)` | Runs a task after Astro builds the site, such as one that checks the built pages |

The package has the plugins below ready to add. Any other plugin is an object that implements `IStarlightPlugin`.

| Plugin | What it adds |
|---|---|
| `new StarlightBlog({ title })` | A blog whose posts are the pages of `src/content/docs/blog/`, with [`starlight-blog`](https://github.com/HiDeoo/starlight-blog) |
| `new StarlightLlmsTxt()` | `llms.txt`, `llms-full.txt` and `llms-small.txt` with the content of the site for AI agents, with [`starlight-llms-txt`](https://github.com/delucis/starlight-llms-txt) |
| `new StarlightChangelogs([...])` | Changelog pages generated from the GitHub releases of one or more repositories, with [`starlight-changelogs`](https://starlight-changelogs.netlify.app/) |
| `new StarlightLinksValidator(options)` | The links validator with options such as `exclude`, when `linksValidator: false` |

```ts
import { ChangelogSidebarLink, StarlightChangelogs } from '@jttc/projen-starlight';

docs.addPlugin(
  new StarlightChangelogs([
    {
      base: 'changelog/vitest',
      owner: 'example',
      repo: 'components',
      title: 'Vitest',
      tagPrefix: 'vitest@',
      sidebar: { label: 'Vitest releases', type: ChangelogSidebarLink.ALL },
    },
  ])
);
```

A changelog reads the releases with the token of the `GITHUB_TOKEN` environment variable when it is set. `tagPrefix` keeps only the releases whose title starts with it and removes it, for the releases of one package of a monorepo. Only one plugin of a site can extend the schema of its pages.

## DocsPublishing

`DocsPublishing` deploys the site to GitHub Pages after every release, and the `docs` workflow deploys the site of any tag or branch on demand. It takes any release that implements `IReleaseLifecycle` of [`@jttc/projen-release`](https://www.npmjs.com/package/@jttc/projen-release), a release of the whole repository or of one package:

```ts
import { DocsPublishing } from '@jttc/projen-starlight';

new DocsPublishing(root, {
  docs,
  release,
  pnpmVersion: '11.9.0',
  nodeVersion: '24',
  prepareSteps: [{ name: 'Build the CLI', run: 'pnpm exec projen build' }],
});
```

The job checks out the tag, installs the workspace, runs `prepareSteps`, builds the site with the `GITHUB_TOKEN` of the job and deploys it with the GitHub Pages actions. GitHub Pages must deploy from GitHub Actions (Settings, Pages, Source).

| Option | Default | What it sets |
|---|---|---|
| `docs` | required | The documentation site |
| `release` | required | The release after which the site of the new tag is deployed |
| `pnpmVersion` | required | pnpm version of the jobs |
| `nodeVersion` | required | Node.js version of the jobs, which must satisfy Astro |
| `prepareSteps` | `[]` | Steps between the installation and the build of the site |
| `workflowName` | `"docs"` | Name of the on-demand workflow and of the jobs |

## Knowledge for agents

Every release also publishes an [Open Knowledge Format](https://github.com/open-knowledge-format/open-knowledge-format) bundle with the same version, for AI agents that work on projects using this package:

```sh
okfpm add ghcr.io/jumptothecloud/projen-starlight-knowledge:<version>
```

## License

[Apache-2.0](https://github.com/JumpToTheCloud/projen-components/blob/main/LICENSE)
