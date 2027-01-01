---
type: "Reference"
title: "ComponentsMonorepo"
description: "ComponentsMonorepo is the private root of a pnpm monorepo of projen component packages, with no opinion on tests, code style or releases."
tags:
  - "projen"
  - "project"
  - "monorepo"
  - "pnpm"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-monorepo"
    title: "@jttc/projen-monorepo on npm"
  - id: "projen-subprojects"
    resource: "https://projen.io/docs/concepts/projects/sub-projects"
    title: "projen: Subprojects"
  - id: "pnpm-workspaces"
    resource: "https://pnpm.io/workspaces"
    title: "pnpm: Workspace"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2027-01-01T11:59:02Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
---
# ComponentsMonorepo

`ComponentsMonorepo` is the private root of a pnpm monorepo of projen component packages; every [ComponentPackage](component-package.md) is one of its subprojects.[^readme][^projen-subprojects]

```ts
const root = new ComponentsMonorepo({
  name: 'example-components',
  description: 'projen components of the example.',
  repository: 'https://github.com/example/components',
  scope: '@example',
});
```

## What it owns

| Feature | What it gives |
|---|---|
| Workspace | A pnpm workspace of `packagesDirectory/*`, with `allowBuilds` for the install scripts pnpm runs[^pnpm-workspaces] |
| Configuration | `.projenrc.ts` and `projenrc/`, with its `tsconfig.json`, for the components of the repository itself |
| Build | `compile` type-checks the configuration and `post-compile` builds every package in dependency order |
| Toolchain | The TypeScript, pnpm and Node.js versions of the root and every package |
| Workflows | The GitHub workflows of projen, with a pull request lint of Conventional Commits types and a weekly upgrade of dependencies |
| Credentials | A GitHub App that can write contents and pull requests, for the workflows that push |

It has no opinion on tests, code style or releases: a repository composes those in its own subclass, in `projenrc/`.[^readme]

## Options

The options also accept those of a projen `TypeScriptProject`, except the versions of its tools.[^readme]

| Option | Default | What it sets |
|---|---|---|
| `name` | required | Name of the private root package |
| `description` | required | One-sentence description of the repository |
| `repository` | required | Source repository URL, shared by every package |
| `scope` | required | npm scope of every package, such as `@example` |
| `packagePrefix` | `"projen-"` | Prefix of the name of every package, after the scope |
| `packagesDirectory` | `"packages"` | Directory of the packages |
| `toolchain` | the defaults of `Toolchain` | `typescriptVersion`, `pnpmVersion`, `minNodeVersion`, `workflowNodeVersion`, `projenRange`, `constructsRange` |
| `credentials` | a GitHub App | Credentials of the workflows that push |
| `allowBuilds` | `{ "@parcel/watcher": false, esbuild: true }` | Dependencies whose install scripts pnpm runs, or refuses |
| `defaultReleaseBranch` | `"main"` | Branch the repository releases from, shared by every package |

[^readme]: [@jttc/projen-monorepo on npm](https://www.npmjs.com/package/@jttc/projen-monorepo)
[^projen-subprojects]: [projen: Subprojects](https://projen.io/docs/concepts/projects/sub-projects)
[^pnpm-workspaces]: [pnpm: Workspace](https://pnpm.io/workspaces)
