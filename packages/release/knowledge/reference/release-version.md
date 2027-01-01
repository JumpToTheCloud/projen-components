---
type: "Reference"
title: "ReleaseVersion"
description: "ReleaseVersion reads the single version of a repository from its committed version file, or 0.0.0 before the first release."
tags:
  - "projen"
  - "release"
  - "version"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-release"
    title: "@jttc/projen-release on npm"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2026-12-27T23:02:36Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
---
# ReleaseVersion

`ReleaseVersion.fromFile(path?)` reads the version of the committed version file, `version.json` by default, or `0.0.0` before the first release, so every synthesized manifest carries the last released version.[^readme] It refuses a file without a `version` string and a value that is not a semantic version.[^readme]

```ts
const version = ReleaseVersion.fromFile();
library.package.addVersion(version.value);
```

[^readme]: [@jttc/projen-release on npm](https://www.npmjs.com/package/@jttc/projen-release)
