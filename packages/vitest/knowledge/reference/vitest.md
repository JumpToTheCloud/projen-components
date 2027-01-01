---
type: "Reference"
title: "Vitest"
description: "The Vitest projen component replaces Jest with Vitest in a Node project and generates its configuration and test tasks."
tags:
  - "projen"
  - "component"
  - "vitest"
  - "testing"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-vitest"
    title: "@jttc/projen-vitest on npm"
  - id: "vitest-projects"
    resource: "https://vitest.dev/guide/projects"
    title: "Vitest: test projects"
  - id: "vitest-coverage"
    resource: "https://vitest.dev/guide/coverage"
    title: "Vitest: coverage"
  - id: "vitest-reporters"
    resource: "https://vitest.dev/guide/reporters"
    title: "Vitest: reporters"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2026-12-27T22:42:34Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
---
# Vitest

`Vitest` replaces Jest with Vitest in a projen `NodeProject`, such as a `TypeScriptProject`.[^readme] The project must disable Jest with `jest: false`; otherwise the constructor throws an error.[^readme]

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
```

## What it generates

| Item | Content |
|---|---|
| `vitest` and `@vitest/coverage-v8` | Development dependencies, `^5` by default; the coverage package only with coverage enabled |
| `vitest.config.mts` | A read-only TypeScript module, marked as generated, that exports `defineConfig` with a `unit` project[^readme], one of the [test projects](https://vitest.dev/guide/projects) of Vitest[^vitest-projects] |
| `test` task | Runs the `unit` project with V8 coverage[^vitest-coverage] and JUnit reports[^vitest-reporters], then `eslint` when the project has it |
| `test:watch` | Runs the `unit` project in watch mode |
| `test:update` | Runs the `unit` project and updates its snapshots |
| `.gitignore` and `.npmignore` | Exclude `coverage/` and `test-reports/`; `.npmignore` also excludes the configuration file |

The JUnit reports are written to `test-reports/<project>.xml`.[^readme]

## Integration and end-to-end tests

The `integration` and `e2e` projects exist only once a component asks for them, so projects without such tests get no task that finds nothing to run.[^readme]

| Method | Adds | Runs |
|---|---|---|
| `enableIntegrationTests()` | The `integration` project and the `test:integration` task | `test/**/*.integration.test.ts`, without coverage |
| `enableEndToEndTests()` | The `e2e` project and the `test:e2e` task | `test/**/*.e2e.test.ts`, with `e2eTestTimeout` as test and hook timeout |

Both methods return the task and return the same task when called again. The `unit` project always excludes the integration and end-to-end files. `e2eCommand` holds the Vitest command line of the end-to-end tests, for environments that run Vitest without projen.[^readme]

`Vitest.of(project)` returns the component of a project, if it has one, so other components can enable a test project without being given it.[^readme]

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

[^readme]: [@jttc/projen-vitest on npm](https://www.npmjs.com/package/@jttc/projen-vitest)
[^vitest-projects]: [Vitest: test projects](https://vitest.dev/guide/projects)
[^vitest-coverage]: [Vitest: coverage](https://vitest.dev/guide/coverage)
[^vitest-reporters]: [Vitest: reporters](https://vitest.dev/guide/reporters)
