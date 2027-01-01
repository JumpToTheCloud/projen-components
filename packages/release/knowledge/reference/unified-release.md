---
type: "Reference"
title: "UnifiedRelease"
description: "The UnifiedRelease projen component releases every npm package of a monorepo with one shared version from a manual GitHub Actions workflow."
tags:
  - "projen"
  - "component"
  - "release"
  - "npm"
  - "github-actions"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-release"
    title: "@jttc/projen-release on npm"
  - id: "npm-provenance"
    resource: "https://docs.npmjs.com/generating-provenance-statements"
    title: "npm: generating provenance statements"
  - id: "conventional-commits"
    resource: "https://www.conventionalcommits.org/en/v1.0.0/"
    title: "Conventional Commits 1.0.0"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2026-12-27T23:05:13Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
---
# UnifiedRelease

`UnifiedRelease` releases the npm packages of a monorepo with a single version, kept in a committed `version.json` that only the release workflow writes.[^readme] The root is created with `release: false`, so projen does not add its own release workflow.[^readme]

```ts
const release = new UnifiedRelease(root, {
  packages: [library],
  credentials: GithubCredentials.fromApp(),
  pnpmVersion: '11.9.0',
  majorVersion: 1,
});
```

## The release workflow

`.github/workflows/release.yml` runs one job, started by hand, with a `dry_run` input that builds without publishing, committing or tagging.[^readme] The job:

1. Bumps the version from the Conventional Commits[^conventional-commits] since the last tag, and stops when nothing is releasable or the tag already exists.
2. Writes the version to `version.json`, synthesizes and builds the workspace.
3. Publishes every package that npm does not have yet, with provenance[^npm-provenance] and public access.
4. Runs the post-publish tasks, so the files they write are part of the release commit.
5. Commits, tags and pushes the commit and the tag atomically to the release branch.
6. Creates the GitHub release with the changelog.[^readme]

A pre-release, such as `1.0.0-rc.0`, goes to the npm dist-tag `next` and becomes a GitHub pre-release; a stable version goes to `latest`.[^readme] Every publishing step can be run again after a failure.[^readme]

## Options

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

## Extension points

`UnifiedRelease` implements [IReleaseLifecycle](release-lifecycle.md): `addPostPublishTask(task)` runs a task after publishing and before the release commit, `addFollowUpJob(id, job)` adds a job that runs only once a release was published, and `tagExpression` is `UnifiedRelease.TAG_EXPRESSION`.[^readme]

[^readme]: [@jttc/projen-release on npm](https://www.npmjs.com/package/@jttc/projen-release)
[^npm-provenance]: [npm: generating provenance statements](https://docs.npmjs.com/generating-provenance-statements)
[^conventional-commits]: [Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/)
