import { describe, expect, it } from 'vitest';
import { MonorepoFixture } from './monorepo-fixture';
import { Toolchain } from '../src';

describe('ComponentPackage', () => {
  it('is named after its directory and points to it in the repository', () => {
    const manifest = MonorepoFixture.create().file(
      'packages/core/package.json'
    );
    expect(manifest.name).toBe('@example/projen-core');
    expect(manifest.repository).toEqual({
      type: 'git',
      url: 'https://github.com/example/components',
      directory: 'packages/core',
    });
    expect(manifest.keywords).toEqual(['core', 'projen']);
    expect(manifest.license).toBe('Apache-2.0');
    expect(manifest.publishConfig).toEqual({ access: 'public' });
  });

  it('runs with the projen of the project that uses it', () => {
    const manifest = MonorepoFixture.create().file(
      'packages/core/package.json'
    );
    expect(manifest.peerDependencies).toEqual({
      projen: Toolchain.PROJEN_RANGE,
      constructs: Toolchain.CONSTRUCTS_RANGE,
    });
    expect(manifest.devDependencies.constructs).toBeDefined();
  });

  it('never publishes its knowledge directory', () => {
    const fixture = MonorepoFixture.create();
    expect(fixture.file('packages/core/.npmignore')).toContain('/knowledge/');
    const custom = MonorepoFixture.create({}, { knowledgeDirectory: 'okf' });
    expect(custom.file('packages/core/.npmignore')).toContain('/okf/');
  });

  it('accepts the options of a TypeScript project', () => {
    const fixture = MonorepoFixture.create(
      {},
      { prettier: true, devDeps: ['yaml@^2'] }
    );
    expect(fixture.has('packages/docs/.prettierrc.json')).toBe(true);
    expect(
      fixture.file('packages/docs/package.json').devDependencies.yaml
    ).toBeDefined();
  });

  it('keeps the projen and constructs ranges of the monorepo toolchain', () => {
    const fixture = MonorepoFixture.create({
      toolchain: { projenRange: '^0.106.0', minNodeVersion: '24.0.0' },
    });
    const manifest = fixture.file('packages/core/package.json');
    expect(manifest.peerDependencies.projen).toBe('^0.106.0');
    expect(manifest.engines.node).toBe('>= 24.0.0');
    expect(fixture.core.directory).toBe('core');
  });

  it('links its npm page to its directory and to the issues of the repository', () => {
    const manifest = MonorepoFixture.create().file(
      'packages/core/package.json'
    );
    expect(manifest.homepage).toBe(
      'https://github.com/example/components/tree/main/packages/core#readme'
    );
    expect(manifest.bugs).toEqual({
      url: 'https://github.com/example/components/issues',
    });
    const custom = MonorepoFixture.create(
      {
        repository: 'https://github.com/example/components.git',
        defaultReleaseBranch: 'trunk',
      },
      { homepage: 'https://example.dev' }
    );
    expect(custom.file('packages/core/package.json').homepage).toBe(
      'https://example.dev'
    );
    expect(custom.file('packages/core/package.json').bugs.url).toBe(
      'https://github.com/example/components/issues'
    );
  });
});
