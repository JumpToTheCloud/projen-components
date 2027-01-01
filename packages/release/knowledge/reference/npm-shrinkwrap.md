---
type: "Reference"
title: "NpmShrinkwrap"
description: "The NpmShrinkwrap projen component locks the npm dependencies of directories served from git on the version a release has just published."
tags:
  - "projen"
  - "component"
  - "release"
  - "npm"
  - "shrinkwrap"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-release"
    title: "@jttc/projen-release on npm"
  - id: "npm-shrinkwrap-json"
    resource: "https://docs.npmjs.com/cli/v11/configuring-npm/npm-shrinkwrap-json"
    title: "npm: npm-shrinkwrap.json"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2026-12-27T23:05:13Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
---
# NpmShrinkwrap

A directory that users install from git instead of npm, such as a Claude Code plugin or a GitHub Action, often pins a package that the same release publishes. `NpmShrinkwrap` writes the `npm-shrinkwrap.json`[^npm-shrinkwrap-json] of every such directory once npm serves the new version, as a post-publish task of an [IReleaseLifecycle](release-lifecycle.md), so the release commit carries the lock of the version it published.[^readme]

```ts
const shrinkwrap = new NpmShrinkwrap(root, {
  release,
  directories: ['plugins/example'],
});
shrinkwrap.addDirectory('actions/example');
```

It locks with `npm install --package-lock-only`, because npm 12 removed `npm shrinkwrap`, and retries for about ten minutes, 40 attempts 15 seconds apart, while npm has not served the new version yet.[^readme] The task runs with bash.[^readme]

| Option | Default | What it sets |
|---|---|---|
| `release` | required | The release after whose publication the directories are locked |
| `directories` | `[]` | Directories to lock, relative to the project, each with a `package.json` |
| `taskName` | `"release:shrinkwrap"` | Name of the task that locks every directory |

[^readme]: [@jttc/projen-release on npm](https://www.npmjs.com/package/@jttc/projen-release)
[^npm-shrinkwrap-json]: [npm: npm-shrinkwrap.json](https://docs.npmjs.com/cli/v11/configuring-npm/npm-shrinkwrap-json)
