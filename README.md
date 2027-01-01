# projen-components

[![OKF v0.3](https://img.shields.io/badge/OKF-v0.3-0A7EA4)](https://github.com/open-knowledge-format/open-knowledge-format/blob/main/SPEC.md)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white)](https://www.conventionalcommits.org/)
[![built with projen](https://img.shields.io/badge/built%20with-projen-ffd43b)](https://projen.io/)
[![projen components](https://img.shields.io/badge/projen-components-ffd43b)](https://projen.io/docs/concepts/components)

[![license](https://img.shields.io/github/license/JumpToTheCloud/projen-components)](LICENSE)

[![build](https://github.com/JumpToTheCloud/projen-components/actions/workflows/build.yml/badge.svg?branch=main)](https://github.com/JumpToTheCloud/projen-components/actions/workflows/build.yml)

Generic [projen](https://projen.io) components, one npm package per component. Every package has its own version and changelog, and ships with an [Open Knowledge Format](https://github.com/open-knowledge-format/open-knowledge-format) bundle of the same version for AI agents.

The components come from the configuration of [okfpm](https://github.com/JumpToTheCloud/okfpm), where they were proven in a real release.

## Packages

| Package | Version | What it does |
|---|---|---|
| [`@jttc/projen-code-style`](packages/code-style) | [![npm](https://img.shields.io/npm/v/@jttc/projen-code-style)](https://www.npmjs.com/package/@jttc/projen-code-style) | Applies the shared code style: Prettier settings and the ESLint order of class members |
| [`@jttc/projen-monorepo`](packages/monorepo) | [![npm](https://img.shields.io/npm/v/@jttc/projen-monorepo)](https://www.npmjs.com/package/@jttc/projen-monorepo) | Project types for a pnpm monorepo of projen component packages, without opinions on tests, style or release |
| [`@jttc/projen-release`](packages/release) | [![npm](https://img.shields.io/npm/v/@jttc/projen-release)](https://www.npmjs.com/package/@jttc/projen-release) | Releases npm packages from GitHub Actions, with one shared version or one version per package |
| [`@jttc/projen-starlight`](packages/starlight) | [![npm](https://img.shields.io/npm/v/@jttc/projen-starlight)](https://www.npmjs.com/package/@jttc/projen-starlight) | Generates an Astro Starlight documentation site and publishes it to GitHub Pages |
| [`@jttc/projen-vitest`](packages/vitest) | [![npm](https://img.shields.io/npm/v/@jttc/projen-vitest)](https://www.npmjs.com/package/@jttc/projen-vitest) | Replaces Jest with Vitest, with unit, integration and end-to-end test projects |

## Development

```sh
pnpm install
npx projen build
```

projen generates every configuration file from `.projenrc.ts` and `projenrc/`; the repository configures itself with its own components. [AGENTS.md](AGENTS.md) describes the layout, the code style, the tests, the release and the commit conventions.

## License

[Apache-2.0](LICENSE)
