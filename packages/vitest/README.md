# @jttc/projen-vitest

[![OKF v0.3](https://img.shields.io/badge/OKF-v0.3-0A7EA4)](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/)
[![built with projen](https://img.shields.io/badge/built%20with-projen-ffd43b)](https://projen.io/)
[![projen component](https://img.shields.io/badge/projen-component-ffd43b)](https://projen.io/docs/concepts/components)

[![npm version](https://img.shields.io/npm/v/@jttc/projen-vitest?logo=npm)](https://www.npmjs.com/package/@jttc/projen-vitest)
[![Node.js version](https://img.shields.io/node/v/@jttc/projen-vitest?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![projen version](https://img.shields.io/npm/dependency-version/@jttc/projen-vitest/peer/projen)](https://projen.io/)
[![unpacked size](https://img.shields.io/npm/unpacked-size/@jttc/projen-vitest)](https://www.npmjs.com/package/@jttc/projen-vitest)
[![license](https://img.shields.io/github/license/JumpToTheCloud/projen-components)](https://github.com/JumpToTheCloud/projen-components/blob/main/LICENSE)

[![build](https://github.com/JumpToTheCloud/projen-components/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/JumpToTheCloud/projen-components/actions/workflows/build.yml)

A [projen](https://projen.io) component that replaces Jest with [Vitest](https://vitest.dev) in a Node project. It generates `vitest.config.mts`, rewires the `test` task and adds unit, integration and end-to-end test projects.

## Installation

Add the package to the development dependencies of your projen project and synthesize:

```ts
const project = new typescript.TypeScriptProject({
  // ...
  devDeps: ['@jttc/projen-vitest'],
});
```

projen and constructs are peer dependencies: the component runs with the projen of your project.

## Usage

Disable Jest in the project and add the component:

```ts
import { typescript } from 'projen';
import { Vitest } from '@jttc/projen-vitest';

const project = new typescript.TypeScriptProject({
  name: 'example',
  defaultReleaseBranch: 'main',
  jest: false,
});

const vitest = new Vitest(project);
vitest.enableIntegrationTests();

project.synth();
```

The component throws an error when the project has Jest enabled, because projen configures Jest while it creates the project.

## What it generates

| Item | Content |
|---|---|
| `vitest` and `@vitest/coverage-v8` | Development dependencies, `^5` by default; the coverage package only with coverage enabled |
| `vitest.config.mts` | A read-only TypeScript module, marked as generated, that exports `defineConfig` with a `unit` project |
| `test` task | Runs the `unit` project with V8 coverage and JUnit reports, then `eslint` when the project has it |
| `test:watch` task | Runs the `unit` project in watch mode |
| `test:update` task | Runs the `unit` project and updates its snapshots |
| `.gitignore` and `.npmignore` | Exclude `coverage/` and `test-reports/`; `.npmignore` also excludes the configuration file |

JUnit reports are written to `test-reports/<project>.xml`.

## Integration and end-to-end tests

The `integration` and `e2e` projects exist only once something asks for them, so a project without such tests gets no task that finds nothing to run.

| Method | Adds | Runs |
|---|---|---|
| `enableIntegrationTests()` | The `integration` project and the `test:integration` task | `test/**/*.integration.test.ts`, without coverage |
| `enableEndToEndTests()` | The `e2e` project and the `test:e2e` task | `test/**/*.e2e.test.ts`, with `e2eTestTimeout` as test and hook timeout |

Both methods return the task, and the same task when called again. The `unit` project always excludes integration and end-to-end files. `e2eCommand` holds the Vitest command line of the end-to-end tests, for environments that run Vitest without projen.

Other components find the component of a project with `Vitest.of(project)`, so they can enable a test project without being given it.

## Options

| Option | Default | What it sets |
|---|---|---|
| `version` | `"^5"` | Range of `vitest` and `@vitest/coverage-v8` |
| `coverage` | `true` | Collect V8 coverage in the `test` task |
| `coverageDirectory` | `"coverage"` | Directory of the coverage reports |
| `include` | `["test/**/*.test.ts"]` | Files of the `unit` project |
| `integrationInclude` | `["test/**/*.integration.test.ts"]` | Files of the `integration` project |
| `e2eInclude` | `["test/**/*.e2e.test.ts"]` | Files of the `e2e` project |
| `e2eTestTimeout` | `120000` | Timeout of each end-to-end test and hook, in milliseconds |
| `globals` | `false` | Inject `describe`, `it`, `expect` and `vi` as globals |
| `junitReporter` | `true` | Write JUnit XML reports to `test-reports/` |
| `configFileName` | `"vitest.config.mts"` | Name of the generated configuration file |
| `sourceDirectory` | `"src"` | Directory whose TypeScript files are measured for coverage |

## Knowledge for agents

Every release also publishes an [Open Knowledge Format](https://github.com/open-knowledge-format/open-knowledge-format) bundle with the same version, for AI agents that work on projects using this package:

```sh
okfpm add ghcr.io/jumptothecloud/projen-vitest-knowledge:<version>
```

## License

[Apache-2.0](https://github.com/JumpToTheCloud/projen-components/blob/main/LICENSE)
