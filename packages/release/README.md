# @jttc/projen-release

[![OKF v0.3](https://img.shields.io/badge/OKF-v0.3-0A7EA4)](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/)
[![built with projen](https://img.shields.io/badge/built%20with-projen-ffd43b)](https://projen.io/)
[![projen component](https://img.shields.io/badge/projen-component-ffd43b)](https://projen.io/docs/concepts/components)

[![npm version](https://img.shields.io/npm/v/@jttc/projen-release?logo=npm)](https://www.npmjs.com/package/@jttc/projen-release)
[![Node.js version](https://img.shields.io/node/v/@jttc/projen-release?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![projen version](https://img.shields.io/npm/dependency-version/@jttc/projen-release/peer/projen)](https://projen.io/)
[![unpacked size](https://img.shields.io/npm/unpacked-size/@jttc/projen-release)](https://www.npmjs.com/package/@jttc/projen-release)
[![license](https://img.shields.io/github/license/JumpToTheCloud/projen-components)](https://github.com/JumpToTheCloud/projen-components/blob/main/LICENSE)

[![build](https://github.com/JumpToTheCloud/projen-components/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/JumpToTheCloud/projen-components/actions/workflows/build.yml)

[projen](https://projen.io) components that release npm packages from GitHub Actions. `UnifiedRelease` releases every package of a monorepo with one shared version; every publishing step can be run again after a failure.

## Installation

Add the package to the development dependencies of your projen project and synthesize:

```ts
const project = new typescript.TypeScriptProject({
  // ...
  devDeps: ['@jttc/projen-release'],
});
```

projen and constructs are peer dependencies: the components run with the projen of your project.

## UnifiedRelease

`UnifiedRelease` releases the npm packages of a monorepo with a single version, kept in a committed `version.json` that only the release workflow writes. Create the root with `release: false`, so projen does not add its own release workflow:

```ts
import { typescript } from 'projen';
import { GithubCredentials } from 'projen/lib/github';
import { ReleaseVersion, UnifiedRelease } from '@jttc/projen-release';

const version = ReleaseVersion.fromFile();
const root = new typescript.TypeScriptProject({
  name: 'example-monorepo',
  defaultReleaseBranch: 'main',
  release: false,
});
const library = new typescript.TypeScriptProject({
  parent: root,
  outdir: 'packages/library',
  name: '@example/library',
  defaultReleaseBranch: 'main',
  release: false,
});
library.package.addVersion(version.value);

const release = new UnifiedRelease(root, {
  packages: [library],
  credentials: GithubCredentials.fromApp(),
  pnpmVersion: '11.9.0',
  majorVersion: 1,
});

root.synth();
```

### The release workflow

`.github/workflows/release.yml` runs one job, started by hand, with a `dry_run` input that builds without publishing, committing or tagging. The job:

1. Bumps the version from the Conventional Commits since the last tag and stops when nothing is releasable or the tag exists.
2. Writes the version to `version.json`, synthesizes and builds the workspace.
3. Publishes every package that npm does not have yet, with provenance and public access.
4. Commits, tags and pushes the commit and the tag atomically to the release branch.
5. Creates the GitHub release with the changelog.

A pre-release, such as `1.0.0-rc.0`, goes to the npm dist-tag `next`, so `npm install` keeps installing the latest stable version, and becomes a GitHub pre-release. A stable version goes to `latest`.

### Options

| Option | Default | What it sets |
|---|---|---|
| `packages` | required | The npm packages every release publishes |
| `credentials` | required | Credentials that push the commit and tag and create the GitHub release |
| `pnpmVersion` | required | pnpm version of the workflow |
| `branch` | `"main"` | Branch the release commit is pushed to |
| `releasableCommits` | features and fixes | Commits that trigger a new version |
| `nodeVersion` | `"22"` | Node.js version of the workflow |
| `versionFile` | `"version.json"` | Name of the committed version file |
| `majorVersion` | any | The only major version released: the first release is `<major>.0.0` |
| `prerelease` | stable | Pre-release identifier, such as `rc`: the first release is `<major>.0.0-rc.0` |

### Follow-up jobs

`addFollowUpJob(id, job)` adds a job that runs only once a release was published, never on a dry run or when nothing was released. Its steps read the new tag from `UnifiedRelease.TAG_EXPRESSION`.

## ReleaseVersion

`ReleaseVersion.fromFile(path?)` reads the version of the committed version file, or `0.0.0` before the first release, so every synthesized manifest carries the last released version. It refuses a file without a `version` string and a value that is not a semantic version.

## NpmPublishCommand

`NpmPublishCommand` renders the bash command that publishes one tarball and can be run again: it skips a version npm already has and picks the dist-tag from the version. `NpmPublishCommand.tarballName(name, version)` gives the file name `pnpm pack` writes, such as `example-library-1.0.0.tgz`.

## Knowledge for agents

Every release also publishes an [Open Knowledge Format](https://github.com/open-knowledge-format/open-knowledge-format) bundle with the same version, for AI agents that work on projects using this package:

```sh
okfpm add ghcr.io/jumptothecloud/projen-release-knowledge:<version>
```

## License

[Apache-2.0](https://github.com/JumpToTheCloud/projen-components/blob/main/LICENSE)
