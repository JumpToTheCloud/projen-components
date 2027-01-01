---
type: "Reference"
title: "CodeStyle"
description: "The CodeStyle projen component applies the shared Prettier settings and the ESLint order of class members to a Node project."
tags:
  - "projen"
  - "component"
  - "prettier"
  - "eslint"
  - "code-style"
sources:
  - id: "readme"
    resource: "https://www.npmjs.com/package/@jttc/projen-code-style"
    title: "@jttc/projen-code-style on npm"
  - id: "prettier-options"
    resource: "https://prettier.io/docs/options"
    title: "Prettier: options"
  - id: "member-ordering"
    resource: "https://typescript-eslint.io/rules/member-ordering/"
    title: "typescript-eslint: member-ordering"
generated:
  by: "claude-code/claude-opus-5-5"
  at: "2026-12-27T22:50:55Z"
verified:
  - by: "human:antonio-marquez"
    at: "2027-01-01T12:10:42Z"
---
# CodeStyle

`CodeStyle` applies a shared code style to a projen `NodeProject`, such as a `TypeScriptProject`.[^readme] The project must enable Prettier with `prettier: true`, because projen sets up Prettier and its ESLint integration while it creates the project; otherwise the constructor throws an error.[^readme]

```ts
import { typescript } from 'projen';
import { CodeStyle } from '@jttc/projen-code-style';

const project = new typescript.TypeScriptProject({
  name: 'example',
  defaultReleaseBranch: 'main',
  prettier: true,
});
new CodeStyle(project);
```

## What it applies

| Tool | Setting |
|---|---|
| Prettier (`.prettierrc.json`) | `singleQuote: true`, `trailingComma: "es5"`, `bracketSpacing: true`, `semi: true`[^prettier-options]; they replace the settings the project was created with[^readme] |
| ESLint (`.eslintrc.json`) | `@typescript-eslint/member-ordering`[^member-ordering]: public static fields and methods, protected static ones, private static ones, then instance fields, the constructor and methods[^readme] |

A project without ESLint gets only the Prettier settings. The shared values are `CodeStyle.PRETTIER_SETTINGS` and `CodeStyle.MEMBER_ORDERING`, and `CodeStyle.of(project)` returns the component of a project, if it has one.[^readme]

## Options

| Option | Default | What it sets |
|---|---|---|
| `prettierSettings` | none | Prettier settings that extend or replace the shared ones, such as `{ printWidth: 100 }` |

[^readme]: [@jttc/projen-code-style on npm](https://www.npmjs.com/package/@jttc/projen-code-style)
[^prettier-options]: [Prettier: options](https://prettier.io/docs/options)
[^member-ordering]: [typescript-eslint: member-ordering](https://typescript-eslint.io/rules/member-ordering/)
