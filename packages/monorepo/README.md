# @jttc/projen-monorepo

[![OKF v0.3](https://img.shields.io/badge/OKF-v0.3-0A7EA4)](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/)
[![built with projen](https://img.shields.io/badge/built%20with-projen-ffd43b)](https://projen.io/)
[![projen component](https://img.shields.io/badge/projen-component-ffd43b)](https://projen.io/docs/concepts/components)

[![npm version](https://img.shields.io/npm/v/@jttc/projen-monorepo?logo=npm)](https://www.npmjs.com/package/@jttc/projen-monorepo)
[![Node.js version](https://img.shields.io/node/v/@jttc/projen-monorepo?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![projen version](https://img.shields.io/npm/dependency-version/@jttc/projen-monorepo/peer/projen)](https://projen.io/)
[![unpacked size](https://img.shields.io/npm/unpacked-size/@jttc/projen-monorepo)](https://www.npmjs.com/package/@jttc/projen-monorepo)
[![license](https://img.shields.io/github/license/JumpToTheCloud/projen-components)](https://github.com/JumpToTheCloud/projen-components/blob/main/LICENSE)

[![build](https://github.com/JumpToTheCloud/projen-components/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/JumpToTheCloud/projen-components/actions/workflows/build.yml)

[projen](https://projen.io) project types for a pnpm monorepo of projen component packages: `ComponentsMonorepo` is the private root and `ComponentPackage` is each package published to npm. They have no opinion on tests, code style or releases: a repository composes those in its own subclasses, in `projenrc/`.

## Installation

Add the package to the development dependencies of the root and synthesize:

```ts
const root = new ComponentsMonorepo({
  // ...
  devDeps: ['@jttc/projen-monorepo'],
});
```

projen and constructs are peer dependencies: the project types run with the projen of your repository.

## ComponentsMonorepo

```ts
import { ComponentPackage, ComponentsMonorepo } from '@jttc/projen-monorepo';

const root = new ComponentsMonorepo({
  name: 'example-components',
  description: 'projen components of the example.',
  repository: 'https://github.com/example/components',
  scope: '@example',
});

new ComponentPackage({
  parent: root,
  directory: 'vitest',
  description: 'projen component that tests with Vitest.',
});

root.synth();
```

The root is a private TypeScript project that owns:

| Feature | What it gives |
|---|---|
| Workspace | A pnpm workspace of `packagesDirectory/*`, with `allowBuilds` for the install scripts pnpm runs |
| Configuration | `.projenrc.ts` and `projenrc/`, with its `tsconfig.json`, for the components of the repository itself |
| Build | `compile` type-checks the configuration and `post-compile` builds every package in dependency order |
| Toolchain | The TypeScript, pnpm and Node.js versions of the root and every package |
| Workflows | The GitHub workflows of projen, with a pull request lint of Conventional Commits types and a weekly upgrade of dependencies |
| Credentials | A GitHub App that can write contents and pull requests, for the workflows that push |

The options also accept those of a projen `TypeScriptProject`, except the versions of its tools.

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

## ComponentPackage

A package in `<packagesDirectory>/<directory>/`, published to npm as `<scope>/<packagePrefix><directory>`, with:

- projen and constructs as peer dependencies, in the ranges of the toolchain, so the components run with the projen of the project that uses them;
- the repository, license, release branch and toolchain of the monorepo;
- public npm access and the `projen` keyword;
- its `knowledge/` directory never published, for the OKF bundle that describes it (`knowledgeDirectory` changes it).

The options also accept those of a projen `TypeScriptProject`, except those the monorepo decides.

## Compose your own opinions

Tests, code style and releases belong to each repository. Subclass the project types in `projenrc/` and apply the components there, so `.projenrc.ts` declares every package on its own:

```ts
import { CodeStyle } from '@jttc/projen-code-style';
import { ComponentPackage, ComponentPackageOptions } from '@jttc/projen-monorepo';
import { Vitest } from '@jttc/projen-vitest';

export class ExamplePackage extends ComponentPackage {
  public constructor(options: ComponentPackageOptions) {
    super({ ...options, prettier: true });
    new Vitest(this);
    new CodeStyle(this);
  }
}
```

Options that differ between packages, such as the versioning of each one with `IndependentRelease` of [`@jttc/projen-release`](https://www.npmjs.com/package/@jttc/projen-release), are options of the subclass.

## Knowledge for agents

Every release also publishes an [Open Knowledge Format](https://github.com/open-knowledge-format/open-knowledge-format) bundle with the same version, for AI agents that work on projects using this package:

```sh
okfpm add ghcr.io/jumptothecloud/projen-monorepo-knowledge:<version>
```

## License

[Apache-2.0](https://github.com/JumpToTheCloud/projen-components/blob/main/LICENSE)
