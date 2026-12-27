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

[projen](https://projen.io) components that release npm packages from GitHub Actions. `UnifiedRelease` releases every package of a monorepo with one shared version, `IndependentRelease` releases each package with its own version, and `NpmShrinkwrap` locks the directories served from git on the version a release published. Every publishing step can be run again after a failure.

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
4. Runs the post-publish tasks, so the files they write are part of the release commit.
5. Commits, tags and pushes the commit and the tag atomically to the release branch.
6. Creates the GitHub release with the changelog.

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

### Extension points

`UnifiedRelease` implements `IReleaseLifecycle`, the interface other components use to hook into a release without depending on how it is made:

| Member | What it does |
|---|---|
| `addPostPublishTask(task)` | Runs a task after the packages are published and before the release commit, never on a dry run or when nothing was released |
| `addFollowUpJob(id, job)` | Adds a job that runs only once a release was published |
| `tagExpression` | Expression of the new tag for the steps of a follow-up job, `UnifiedRelease.TAG_EXPRESSION` |

## IndependentRelease

`IndependentRelease` releases every package of a workspace with its own version, tag and changelog, computed only from the commits that touch the directory of the package. The tags are `<directory>@v<version>`, such as `core@v1.2.0`:

```ts
import { IndependentRelease } from '@jttc/projen-release';

const release = new IndependentRelease(root, {
  credentials: GithubCredentials.fromApp(),
  pnpmVersion: '11.9.0',
});
release.addPackage(core, { majorVersion: 1 });
release.addPackage(docs, { majorVersion: 1, prerelease: 'rc' });
```

The component holds what every package shares; each package joins it with `addPackage(pkg, options)` and its own versioning, so `core` above is stable while `docs` is a release candidate.

`.github/workflows/release.yml` runs one job, started by hand, with a `dry_run` input. The job:

1. Bumps every package from its own tags; a package with no `feat` or `fix` commit since its last tag keeps its released version.
2. Builds the workspace when at least one package has a tag that does not exist yet.
3. For each such package, in dependency order, publishes it with provenance and runs its post-publish tasks.
4. Restores the committed versions, commits only what the post-publish tasks wrote, and pushes the commit and every new tag atomically.
5. Creates one GitHub release per package with its changelog; a pre-release becomes a GitHub pre-release and goes to the npm dist-tag `next`.

Versions are never committed: every package reads its version from its latest tag, so a package that is not released still gives its dependents its released version when `workspace:^` is replaced on publication.

`addPackage` and `forPackage(pkg)` return the `PackageRelease` of a package, which implements `IReleaseLifecycle` for that package alone: its post-publish tasks run only when it is published, and its follow-up jobs read its tag.

```ts
new NpmShrinkwrap(root, {
  release: release.forPackage(core),
  directories: ['plugins/example'],
  taskName: 'release:core:shrinkwrap',
});
```

| Option | Default | What it sets |
|---|---|---|
| `credentials` | required | Credentials that push the commit and tags and create the GitHub releases |
| `pnpmVersion` | required | pnpm version of the workflow |
| `nodeVersion` | `"22"` | Node.js version of the workflow |
| `branch` | `"main"` | Branch the release commit is pushed to |
| `npmTokenSecret` | trusted publishing | Repository secret with an npm token, for the first publication before npm trusts the workflow |

The options of `addPackage` version one package:

| Option | Default | What it sets |
|---|---|---|
| `releasableTypes` | `["feat", "fix"]` | Conventional Commits types that release the package |
| `majorVersion` | any | The only major version released of the package |
| `prerelease` | stable | Pre-release identifier of the package, such as `rc` |

`PackageOrder` gives the dependency order and refuses packages that depend on each other.

## NpmShrinkwrap

A directory that users install from git instead of npm, such as a Claude Code plugin or a GitHub Action, often pins a package that the same release publishes. `NpmShrinkwrap` writes the `npm-shrinkwrap.json` of every such directory once npm serves the new version, as a post-publish task, so the release commit carries the lock of the version it published:

```ts
import { NpmShrinkwrap } from '@jttc/projen-release';

const shrinkwrap = new NpmShrinkwrap(root, {
  release,
  directories: ['plugins/example'],
});
shrinkwrap.addDirectory('actions/example');
```

It locks with `npm install --package-lock-only`, because npm 12 removed `npm shrinkwrap`, and retries for about ten minutes while npm has not served the new version yet.

| Option | Default | What it sets |
|---|---|---|
| `release` | required | The release, any `IReleaseLifecycle` such as a `UnifiedRelease` or a `PackageRelease`, after whose publication the directories are locked |
| `directories` | `[]` | Directories to lock, relative to the project, each with a `package.json` |
| `taskName` | `"release:shrinkwrap"` | Name of the task that locks every directory |

## ReleaseVersion

`ReleaseVersion.fromFile(path?)` reads the version of the committed version file, or `0.0.0` before the first release, so every synthesized manifest carries the last released version. It refuses a file without a `version` string and a value that is not a semantic version.

## NpmPublishCommand

`NpmPublishCommand` renders the bash command that publishes one tarball and can be run again: it skips a version npm already has and picks the dist-tag from the version. `NpmPublishCommand.tarballName(name, version)` gives the file name `pnpm pack` writes, such as `example-library-1.0.0.tgz`.

## NpmAvailabilityWait

`NpmAvailabilityWait` retries a bash command until npm serves a version it has just published: up to 40 attempts, 15 seconds apart, about ten minutes in all, and fails when the command never succeeds.

## Knowledge for agents

Every release also publishes an [Open Knowledge Format](https://github.com/open-knowledge-format/open-knowledge-format) bundle with the same version, for AI agents that work on projects using this package:

```sh
okfpm add ghcr.io/jumptothecloud/projen-release-knowledge:<version>
```

## License

[Apache-2.0](https://github.com/JumpToTheCloud/projen-components/blob/main/LICENSE)
