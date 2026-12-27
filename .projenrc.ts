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
];
for (const component of packages) {
  new Vitest(component);
  new CodeStyle(component);
}

root.synth();
