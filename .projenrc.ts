import { ComponentsMonorepo } from './projenrc';

const root = new ComponentsMonorepo({
  repository: 'https://github.com/JumpToTheCloud/projen-components',
  description:
    'Monorepo of generic projen components, one npm package per component.',
});

root.synth();
