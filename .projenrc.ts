import { Vitest } from './packages/vitest/src';
import { ComponentPackage, ComponentsMonorepo } from './projenrc';

const root = new ComponentsMonorepo({
  repository: 'https://github.com/JumpToTheCloud/projen-components',
  description:
    'Monorepo of generic projen components, one npm package per component.',
});

const vitest = new ComponentPackage({
  parent: root,
  directory: 'vitest',
  description:
    'projen component that replaces Jest with Vitest: unit, integration and end-to-end projects.',
  keywords: ['vitest', 'testing'],
});
new Vitest(vitest);

root.synth();
