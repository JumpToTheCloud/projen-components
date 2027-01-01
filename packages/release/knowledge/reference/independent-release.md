---
type: "Reference"
title: "IndependentRelease"
description: "The IndependentRelease projen component releases every npm package of a workspace with its own version, tag and changelog from a manual GitHub Actions workflow."
tags:
  - "projen"
  - "component"
  - "release"
  - "npm"
  - "monorepo"
  - "github-actions"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-release"
    title: "@jttc/projen-release on npm"
  - id: "pnpm-workspace-protocol"
    resource: "https://pnpm.io/workspaces#workspace-protocol-workspace"
    title: "pnpm: workspace protocol"
  - id: "npm-trusted-publishers"
    resource: "https://docs.npmjs.com/trusted-publishers"
    title: "npm: trusted publishing"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2026-12-28T07:03:15Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
---
# IndependentRelease

`IndependentRelease` releases every package of a workspace with its own version, tag and changelog, computed only from the commits that touch the directory of the package.[^readme] The tags are `<directory>@v<version>`, such as `core@v1.2.0`.[^readme]

```ts
const release = new IndependentRelease(root, {
  credentials: GithubCredentials.fromApp(),
  pnpmVersion: '11.9.0',
});
release.addPackage(core, { majorVersion: 1 });
release.addPackage(docs, { majorVersion: 1, prerelease: 'rc' });
```

The component holds what every package shares; each package joins it with `addPackage(pkg, options)` and its own versioning, so `core` above is stable while `docs` is a release candidate.[^readme]

## The release workflow

`.github/workflows/release.yml` runs one job, started by hand, with a `dry_run` input.[^readme] The job:

1. Bumps every package from its own tags; a package with no `feat` or `fix` commit since its last tag keeps its released version.
2. Builds the workspace when at least one package has a tag that does not exist yet.
3. For each such package, in dependency order, publishes it with provenance and runs its post-publish tasks.
4. Restores the committed versions, commits only what the post-publish tasks wrote, and pushes the commit and every new tag atomically.
5. Creates one GitHub release per package with its changelog; a pre-release becomes a GitHub pre-release and goes to the npm dist-tag `next`.[^readme]

Versions are never committed: every package reads its version from its latest tag, so a package that is not released still gives its dependents its released version when pnpm replaces `workspace:^` on publication.[^readme][^pnpm-workspace-protocol]

## One package

`addPackage` and `forPackage(pkg)` return the `PackageRelease` of a package, which implements [IReleaseLifecycle](release-lifecycle.md) for that package alone: its post-publish tasks run only when it is published, and its follow-up jobs read its tag.[^readme] A component such as [NpmShrinkwrap](npm-shrinkwrap.md) takes it as its release.

## Options

| Option | Default | What it sets |
|---|---|---|
| `credentials` | required | Credentials that push the commit and tags and create the GitHub releases |
| `pnpmVersion` | required | pnpm version of the workflow |
| `nodeVersion` | `"22"` | Node.js version of the workflow |
| `branch` | `"main"` | Branch the release commit is pushed to |
| `npmTokenSecret` | trusted publishing[^npm-trusted-publishers] | Repository secret with an npm token, for the first publication before npm trusts the workflow |

The options of `addPackage` version one package:

| Option | Default | What it sets |
|---|---|---|
| `releasableTypes` | `["feat", "fix"]` | Conventional Commits types that release the package |
| `majorVersion` | any | The only major version released of the package |
| `prerelease` | stable | Pre-release identifier of the package, such as `rc` |

`PackageOrder` gives the dependency order and refuses packages that depend on each other.[^readme]

[^readme]: [@jttc/projen-release on npm](https://www.npmjs.com/package/@jttc/projen-release)
[^pnpm-workspace-protocol]: [pnpm: workspace protocol](https://pnpm.io/workspaces#workspace-protocol-workspace)
[^npm-trusted-publishers]: [npm: trusted publishing](https://docs.npmjs.com/trusted-publishers)
