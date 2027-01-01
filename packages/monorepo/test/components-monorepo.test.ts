import { GithubCredentials } from 'projen/lib/github';
import { describe, expect, it } from 'vitest';
import { MonorepoFixture } from './monorepo-fixture';
import { ComponentsMonorepo, Toolchain } from '../src';

describe('ComponentsMonorepo', () => {
  it('is a private pnpm workspace of the packages directory', () => {
    const fixture = MonorepoFixture.create();
    expect(fixture.file('package.json').private).toBe(true);
    expect(fixture.file('pnpm-workspace.yaml')).toMatchObject({
      packages: ['packages/*'],
      allowBuilds: { '@parcel/watcher': false, esbuild: true },
    });
  });

  it('type-checks its configuration and builds every package in dependency order', () => {
    const tasks = MonorepoFixture.create().file('.projen/tasks.json').tasks;
    expect(tasks.compile.steps).toEqual([
      {
        name: 'Type-check the repository configuration',
        exec: 'tsc --noEmit',
      },
    ]);
    expect(tasks['post-compile'].steps).toContainEqual({
      name: 'Build every package in dependency order',
      exec: 'pnpm --recursive --workspace-concurrency=1 run build',
    });
    expect(tasks.package.steps).toBeUndefined();
  });

  it('keeps its configuration in projenrc/', () => {
    const fixture = MonorepoFixture.create();
    expect(fixture.has('projenrc/tsconfig.json')).toBe(true);
    expect(fixture.file('tsconfig.json').include).toEqual(['projenrc/**/*.ts']);
    expect(fixture.file('tsconfig.json').compilerOptions.rootDir).toBe('.');
  });

  it('uses the default toolchain, or the versions it is given', () => {
    const defaults = MonorepoFixture.create().file('package.json');
    expect(defaults.packageManager).toBe(`pnpm@${Toolchain.PNPM_VERSION}`);
    expect(defaults.engines.node).toBe(`>= ${Toolchain.MIN_NODE_VERSION}`);

    const custom = MonorepoFixture.create({
      toolchain: { pnpmVersion: '11.10.0', workflowNodeVersion: '24' },
    });
    expect(custom.file('package.json').packageManager).toBe('pnpm@11.10.0');
    expect(custom.file('packages/core/package.json').packageManager).toBe(
      'pnpm@11.10.0'
    );
    const build = custom.file('.github/workflows/build.yml');
    const setupNode = build.jobs.build.steps.find((step: { uses?: string }) =>
      step.uses?.startsWith('actions/setup-node')
    );
    expect(setupNode.with['node-version']).toBe('24');
  });

  it('lints the titles of pull requests and upgrades dependencies every week', () => {
    const fixture = MonorepoFixture.create();
    const lint = fixture.file('.github/workflows/pull-request-lint.yml');
    const types = lint.jobs.validate.steps[0].with.types.split('\n');
    expect(types).toEqual(ComponentsMonorepo.PULL_REQUEST_TYPES);
    expect(fixture.file('.github/workflows/upgrade.yml').on.schedule).toEqual([
      { cron: '0 0 * * 1' },
    ]);
  });

  it('pushes with a GitHub App by default, or with the credentials it is given', () => {
    const fixture = MonorepoFixture.create();
    expect(fixture.root.credentials.tokenRef).toContain('steps.generate_token');
    const token = GithubCredentials.fromPersonalAccessToken();
    expect(
      MonorepoFixture.create({ credentials: token }).root.credentials
    ).toBe(token);
  });

  it('has no opinion on tests, code style or releases', () => {
    const fixture = MonorepoFixture.create();
    const devDeps = Object.keys(fixture.file('package.json').devDependencies);
    expect(devDeps).not.toContain('jest');
    expect(devDeps).not.toContain('prettier');
    expect(fixture.has('.github/workflows/release.yml')).toBe(false);
    expect(fixture.has('packages/core/vitest.config.mts')).toBe(false);
  });

  it('places and names the packages as it is told', () => {
    const fixture = MonorepoFixture.create({
      packagesDirectory: 'components',
      packagePrefix: 'kit-',
    });
    expect(fixture.file('pnpm-workspace.yaml').packages).toEqual([
      'components/*',
    ]);
    expect(fixture.file('components/core/package.json').name).toBe(
      '@example/kit-core'
    );
  });
});
