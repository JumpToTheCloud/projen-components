import { CodeStyle } from './packages/code-style/src';
import { Vitest } from './packages/vitest/src';
import { ComponentPackage, ComponentsMonorepo } from './projenrc';

const root = new ComponentsMonorepo({
  repository: 'https://github.com/JumpToTheCloud/projen-components',
  description:
    'Monorepo of generic projen components, one npm package per component.',
});
new CodeStyle(root);

const packages = [
  new ComponentPackage({
    parent: root,
    directory: 'vitest',
    description:
      'projen component that replaces Jest with Vitest: unit, integration and end-to-end projects.',
    keywords: ['vitest', 'testing'],
  }),
  new ComponentPackage({
    parent: root,
    directory: 'code-style',
    description:
      'projen component that applies a shared code style: Prettier settings and the ESLint order of class members.',
    keywords: ['prettier', 'eslint', 'code-style'],
  }),
  new ComponentPackage({
    parent: root,
    directory: 'release',
    description:
      'projen components that release npm packages from GitHub Actions, with one shared version or one version per package.',
    keywords: ['release', 'npm', 'github-actions', 'monorepo'],
    devDeps: ['yaml@^2'],
  }),
  new ComponentPackage({
    parent: root,
    directory: 'starlight',
    description:
      'projen components that generate an Astro Starlight documentation site and publish it to GitHub Pages.',
    keywords: ['starlight', 'astro', 'documentation', 'github-pages'],
    deps: ['@jttc/projen-release@workspace:^'],
    devDeps: ['yaml@^2'],
  }),
];
for (const component of packages) {
  new Vitest(component);
  new CodeStyle(component);
}

root.synth();
