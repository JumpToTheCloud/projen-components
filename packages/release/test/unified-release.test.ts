import { describe, expect, it } from 'vitest';
import { ReleaseMonorepoFixture } from './release-monorepo-fixture';
import { NpmPublishCommand, UnifiedRelease } from '../src';

describe('UnifiedRelease', () => {
  it('runs every release step in one manually triggered job, in order', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    expect(fixture.workflow.on.workflow_dispatch.inputs.dry_run.type).toBe(
      'boolean'
    );
    const job = fixture.workflow.jobs.release;
    expect(job.permissions).toEqual({
      contents: 'write',
      'id-token': 'write',
    });
    const names = job.steps.map((step: { name: string }) => step.name);
    const order = [
      'Bump version',
      'Check for a new version',
      'Synchronize version',
      'Build',
      'Publish npm packages',
      'Run post-publish tasks',
      'Commit, tag and push',
      'Create GitHub release',
    ];
    const indices = order.map((name) => names.indexOf(name));
    expect(indices.every((index) => index >= 0)).toBe(true);
    expect(indices).toEqual([...indices].sort((left, right) => left - right));
  });

  it('skips publishing on a dry run and pushes the commit and tag atomically', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    expect(fixture.step('Publish npm packages').if).toContain(
      '!inputs.dry_run'
    );
    expect(fixture.step('Commit, tag and push').run).toContain(
      'git push --atomic origin HEAD:main "refs/tags/$TAG"'
    );
  });

  it('pushes to another release branch on request', () => {
    const fixture = ReleaseMonorepoFixture.synth({ branch: 'release' });
    expect(fixture.step('Commit, tag and push').run).toContain('HEAD:release');
  });

  it('publishes only versions that are not on npm yet, with provenance', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    const step = fixture.tasks['release:publish'].steps[0];
    expect(step.name).toBe('Publish @example/library');
    expect(step.exec).toContain('npm view "@example/library@$VERSION" version');
    expect(step.exec).toContain(
      'npm publish "packages/library/dist/js/example-library-$VERSION.tgz" --provenance --access public'
    );
  });

  it('runs the publish task with bash, which its shell syntax needs', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    expect(fixture.tasks['release:publish'].shell).toEqual(['bash', '-c']);
  });

  it('writes the bumped version to the committed version file and synthesizes', () => {
    const fixture = ReleaseMonorepoFixture.synth({
      versionFile: 'release.json',
    });
    const steps = fixture.tasks['release:sync-version'].steps;
    expect(steps[0].exec).toContain("fs.writeFileSync('release.json'");
    expect(steps.slice(1)).toEqual([{ spawn: 'unbump' }, { spawn: 'default' }]);
  });

  it('bumps stable versions of the configured major version', () => {
    const fixture = ReleaseMonorepoFixture.synth({ majorVersion: 1 });
    const bump = fixture.tasks.bump;
    expect(bump.env).toMatchObject({ MAJOR: '1' });
    expect(bump.env.PRERELEASE).toBeUndefined();
  });

  it('bumps only release candidates of the configured major version on request', () => {
    const fixture = ReleaseMonorepoFixture.synth({
      majorVersion: 1,
      prerelease: 'rc',
    });
    expect(fixture.tasks.bump.env).toMatchObject({
      MAJOR: '1',
      PRERELEASE: 'rc',
    });
  });

  it('publishes a pre-release to the next dist-tag and a stable version to latest', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    const step = fixture.tasks['release:publish'].steps[0].exec as string;
    expect(step).toContain(
      `case "$VERSION" in *-*) DIST_TAG=${NpmPublishCommand.PRERELEASE_DIST_TAG} ;; *) DIST_TAG=latest ;; esac`
    );
    expect(step).toContain('--tag "$DIST_TAG"');
  });

  it('marks the GitHub release of a pre-release as a pre-release', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    const run = fixture.step('Create GitHub release').run;
    expect(run).toContain(
      'case "$TAG" in *-*) PRERELEASE=--prerelease ;; *) PRERELEASE= ;; esac'
    );
    expect(run).toContain('--verify-tag $PRERELEASE');
  });

  it('adds follow-up jobs that run only after a release was published', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    fixture.release.addFollowUpJob('announce', {
      runsOn: ['ubuntu-latest'],
      permissions: {},
      steps: [{ run: `echo ${UnifiedRelease.TAG_EXPRESSION}` }],
    });
    const job = fixture.workflow.jobs.announce;
    expect([job.needs].flat()).toEqual(['release']);
    expect(job.if).toBe("needs.release.outputs.published == 'true'");
    expect(job.steps[0].run).toBe('echo ${{ needs.release.outputs.tag }}');
  });

  it('runs the post-publish tasks after publishing and before the release commit', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    const task = fixture.root.addTask('lock');
    fixture.release.addPostPublishTask(task);
    expect(fixture.tasks['release:post-publish'].steps).toEqual([
      { spawn: 'lock' },
    ]);
    const step = fixture.step('Run post-publish tasks');
    expect(step.run).toBe('pnpm exec projen release:post-publish');
    expect(step.if).toContain('!inputs.dry_run');
  });

  it('exposes the tag of the release to other components', () => {
    const fixture = ReleaseMonorepoFixture.synth();
    expect(fixture.release.tagExpression).toBe(UnifiedRelease.TAG_EXPRESSION);
  });
});
