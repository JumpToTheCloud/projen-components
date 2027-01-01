import { ComponentPackage, ComponentsMonorepo } from './projenrc';

const root = new ComponentsMonorepo({
  repository: 'https://github.com/JumpToTheCloud/projen-components',
  description:
    'Monorepo of generic projen components, one npm package per component.',
});

new ComponentPackage({
  parent: root,
  directory: 'vitest',
  description:
    'projen component that replaces Jest with Vitest: unit, integration and end-to-end projects.',
  keywords: ['vitest', 'testing'],
  majorVersion: 1,
  prerelease: 'rc',
});

new ComponentPackage({
  parent: root,
  directory: 'code-style',
  description:
    'projen component that applies a shared code style: Prettier settings and the ESLint order of class members.',
  keywords: ['prettier', 'eslint', 'code-style'],
  majorVersion: 1,
  prerelease: 'rc',
});

new ComponentPackage({
  parent: root,
  directory: 'release',
  description:
    'projen components that release npm packages from GitHub Actions, with one shared version or one version per package.',
  keywords: ['release', 'npm', 'github-actions', 'monorepo'],
  devDeps: ['yaml@^2'],
  majorVersion: 1,
  prerelease: 'rc',
});

new ComponentPackage({
  parent: root,
  directory: 'starlight',
  description:
    'projen components that generate an Astro Starlight documentation site and publish it to GitHub Pages.',
  keywords: ['starlight', 'astro', 'documentation', 'github-pages'],
  deps: ['@jttc/projen-release@workspace:^'],
  devDeps: ['yaml@^2'],
  majorVersion: 1,
  prerelease: 'rc',
});

new ComponentPackage({
  parent: root,
  directory: 'monorepo',
  description:
    'projen project types for a pnpm monorepo of projen component packages, without opinions on tests, style or release.',
  keywords: ['monorepo', 'pnpm', 'workspace', 'components'],
  devDeps: ['yaml@^2'],
  majorVersion: 1,
  prerelease: 'rc',
});

root.synth();
