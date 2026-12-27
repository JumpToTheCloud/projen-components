# @jttc/projen-code-style

[![OKF v0.3](https://img.shields.io/badge/OKF-v0.3-0A7EA4)](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/)
[![built with projen](https://img.shields.io/badge/built%20with-projen-ffd43b)](https://projen.io/)
[![projen component](https://img.shields.io/badge/projen-component-ffd43b)](https://projen.io/docs/concepts/components)

[![npm version](https://img.shields.io/npm/v/@jttc/projen-code-style?logo=npm)](https://www.npmjs.com/package/@jttc/projen-code-style)
[![Node.js version](https://img.shields.io/node/v/@jttc/projen-code-style?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![projen version](https://img.shields.io/npm/dependency-version/@jttc/projen-code-style/peer/projen)](https://projen.io/)
[![unpacked size](https://img.shields.io/npm/unpacked-size/@jttc/projen-code-style)](https://www.npmjs.com/package/@jttc/projen-code-style)
[![license](https://img.shields.io/github/license/JumpToTheCloud/projen-components)](https://github.com/JumpToTheCloud/projen-components/blob/main/LICENSE)

[![build](https://github.com/JumpToTheCloud/projen-components/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/JumpToTheCloud/projen-components/actions/workflows/build.yml)

A [projen](https://projen.io) component that applies a shared code style to a Node project: the [Prettier](https://prettier.io) settings and the ESLint order of class members.

## Installation

Add the package to the development dependencies of your projen project and synthesize:

```ts
const project = new typescript.TypeScriptProject({
  // ...
  devDeps: ['@jttc/projen-code-style'],
});
```

projen and constructs are peer dependencies: the component runs with the projen of your project.

## Usage

Enable Prettier in the project and add the component:

```ts
import { typescript } from 'projen';
import { CodeStyle } from '@jttc/projen-code-style';

const project = new typescript.TypeScriptProject({
  name: 'example',
  defaultReleaseBranch: 'main',
  prettier: true,
});

new CodeStyle(project);

project.synth();
```

The component throws an error when the project has no Prettier, because projen sets up Prettier and its ESLint integration while it creates the project.

## What it applies

| Tool | Setting |
|---|---|
| Prettier (`.prettierrc.json`) | `singleQuote: true`, `trailingComma: "es5"`, `bracketSpacing: true`, `semi: true`; they replace the settings the project was created with |
| ESLint (`.eslintrc.json`) | `@typescript-eslint/member-ordering`: public static fields and methods, protected static ones, private static ones, then instance fields, the constructor and methods |

A project without ESLint gets only the Prettier settings. The shared values are available as `CodeStyle.PRETTIER_SETTINGS` and `CodeStyle.MEMBER_ORDERING`, and other components find the component of a project with `CodeStyle.of(project)`.

## Options

| Option | Default | What it sets |
|---|---|---|
| `prettierSettings` | none | Prettier settings that extend or replace the shared ones, such as `{ printWidth: 100 }` |

## Knowledge for agents

Every release also publishes an [Open Knowledge Format](https://github.com/open-knowledge-format/open-knowledge-format) bundle with the same version, for AI agents that work on projects using this package:

```sh
okfpm add ghcr.io/jumptothecloud/projen-code-style-knowledge:<version>
```

## License

[Apache-2.0](https://github.com/JumpToTheCloud/projen-components/blob/main/LICENSE)
