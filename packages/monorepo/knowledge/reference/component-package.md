---
type: "Reference"
title: "ComponentPackage"
description: "ComponentPackage is a package of projen components in a ComponentsMonorepo, published to npm with projen and constructs as peer dependencies."
tags:
  - "projen"
  - "project"
  - "package"
  - "npm"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-monorepo"
    title: "@jttc/projen-monorepo on npm"
  - id: "npm-peer-dependencies"
    resource: "https://docs.npmjs.com/cli/v11/configuring-npm/package-json#peerdependencies"
    title: "npm: peerDependencies"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2027-01-01T11:59:02Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
---
# ComponentPackage

`ComponentPackage` is a package in `<packagesDirectory>/<directory>/` of a [ComponentsMonorepo](components-monorepo.md), published to npm as `<scope>/<packagePrefix><directory>`.[^readme]

```ts
new ComponentPackage({
  parent: root,
  directory: 'vitest',
  description: 'projen component that tests with Vitest.',
});
```

## What it gets

- projen and constructs as peer dependencies, in the ranges of the toolchain, so the components run with the projen of the project that uses them.[^readme][^npm-peer-dependencies]
- The repository, license, release branch and toolchain of the monorepo.[^readme]
- Public npm access and the `projen` keyword.[^readme]
- Its `knowledge/` directory never published, for the OKF bundle that describes it; `knowledgeDirectory` changes it.[^readme]

The options also accept those of a projen `TypeScriptProject`, except those the monorepo decides.[^readme]

## Compose your own opinions

Tests, code style and releases belong to each repository: subclass `ComponentPackage` in `projenrc/` and apply the components there, so `.projenrc.ts` declares every package on its own. Options that differ between packages, such as the versioning of each one, are options of the subclass.[^readme]

```ts
export class ExamplePackage extends ComponentPackage {
  public constructor(options: ComponentPackageOptions) {
    super({ ...options, prettier: true });
    new Vitest(this);
    new CodeStyle(this);
  }
}
```

[^readme]: [@jttc/projen-monorepo on npm](https://www.npmjs.com/package/@jttc/projen-monorepo)
[^npm-peer-dependencies]: [npm: peerDependencies](https://docs.npmjs.com/cli/v11/configuring-npm/package-json#peerdependencies)
