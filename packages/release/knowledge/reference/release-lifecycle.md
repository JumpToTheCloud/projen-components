---
type: "Reference"
title: "IReleaseLifecycle"
description: "IReleaseLifecycle is the interface other components use to hook into a release: post-publish tasks, follow-up jobs and the new tag."
tags:
  - "projen"
  - "release"
  - "extension-point"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-release"
    title: "@jttc/projen-release on npm"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2026-12-27T23:09:52Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
---
# IReleaseLifecycle

`IReleaseLifecycle` is the interface other components use to hook into a release without depending on how it is made.[^readme] [UnifiedRelease](unified-release.md) implements it for the whole repository, and the `PackageRelease` of an [IndependentRelease](independent-release.md) implements it for one package.[^readme]

| Member | What it does |
|---|---|
| `addPostPublishTask(task)` | Runs a task after the packages are published and before the release commit, never on a dry run or when nothing was released |
| `addFollowUpJob(id, job)` | Adds a job that runs only once a release was published |
| `tagExpression` | Expression of the new tag for the steps of a follow-up job |

A component that takes an `IReleaseLifecycle`, such as [NpmShrinkwrap](npm-shrinkwrap.md), works with any release that implements it.[^readme]

[^readme]: [@jttc/projen-release on npm](https://www.npmjs.com/package/@jttc/projen-release)
