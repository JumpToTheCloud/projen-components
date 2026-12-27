import { describe, expect, it } from 'vitest';
import { ReleaseMonorepoFixture } from './release-monorepo-fixture';
import { NpmAvailabilityWait, NpmShrinkwrap } from '../src';

describe('NpmShrinkwrap', () => {
  it('locks every directory as a post-publish task of the release', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    const shrinkwrap = new NpmShrinkwrap(fixture.root, {
      release: fixture.release,
      directories: ['plugins/example'],
    });
    shrinkwrap.addDirectory('actions/example');
    const task = fixture.tasks['release:shrinkwrap'];
    expect(
      task.steps.map((step: { cwd: string; name: string }) => [
        step.name,
        step.cwd,
      ])
    ).toEqual([
      ['Lock plugins/example', 'plugins/example'],
      ['Lock actions/example', 'actions/example'],
    ]);
    expect(fixture.tasks['release:post-publish'].steps).toEqual([
      { spawn: 'release:shrinkwrap' },
    ]);
  });

  it('writes npm-shrinkwrap.json with npm install, since npm 12 removed npm shrinkwrap', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    new NpmShrinkwrap(fixture.root, {
      release: fixture.release,
      directories: ['plugins/example'],
    });
    const step = fixture.tasks['release:shrinkwrap'].steps[0].exec as string;
    expect(step).toContain(
      'npm install --package-lock-only --ignore-scripts --no-audit --no-fund'
    );
    expect(step).toContain(
      '{ [ ! -f package-lock.json ] || mv -f package-lock.json npm-shrinkwrap.json; }'
    );
    expect(step).not.toContain('npm shrinkwrap');
  });

  it('waits about ten minutes for npm to serve the new version, with bash', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    new NpmShrinkwrap(fixture.root, {
      release: fixture.release,
      directories: ['plugins/example'],
    });
    const task = fixture.tasks['release:shrinkwrap'];
    expect(task.shell).toEqual(['bash', '-c']);
    expect(
      task.steps[0].exec.startsWith('for attempt in $(seq 1 40); do')
    ).toBe(true);
    expect(task.steps[0].exec).toContain('sleep 15');
    expect(
      NpmAvailabilityWait.ATTEMPTS * NpmAvailabilityWait.INTERVAL_SECONDS
    ).toBe(600);
  });

  it('names its task on request, so one project can lock for several releases', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    new NpmShrinkwrap(fixture.root, {
      release: fixture.release,
      taskName: 'release:lock-plugins',
    });
    expect(fixture.tasks).toHaveProperty('release:lock-plugins');
  });
});
