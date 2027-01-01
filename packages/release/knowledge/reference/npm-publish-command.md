---
type: "Reference"
title: "NpmPublishCommand"
description: "NpmPublishCommand renders the bash command that publishes one npm tarball, skips a version npm already has and picks the dist-tag from the version."
tags:
  - "release"
  - "npm"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-release"
    title: "@jttc/projen-release on npm"
  - id: "npm-dist-tag"
    resource: "https://docs.npmjs.com/cli/commands/npm-dist-tag"
    title: "npm: dist-tag"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2026-12-27T23:02:36Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
---
# NpmPublishCommand

`NpmPublishCommand` renders the bash command that publishes one tarball and can be run again: it skips a version npm already has, publishes with provenance and public access, and picks the dist-tag[^npm-dist-tag] from the version, `next` for a pre-release and `latest` for a stable version.[^readme]

`NpmPublishCommand.tarballName(name, version)` gives the file name `pnpm pack` writes, such as `example-library-1.0.0.tgz`.[^readme]

[^readme]: [@jttc/projen-release on npm](https://www.npmjs.com/package/@jttc/projen-release)
[^npm-dist-tag]: [npm: dist-tag](https://docs.npmjs.com/cli/commands/npm-dist-tag)
