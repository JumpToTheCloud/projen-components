import { execFileSync } from 'node:child_process';
import { Testing, typescript } from 'projen';
import { GithubCredentials } from 'projen/lib/github';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { IndependentRelease } from '../src';
import { IndependentMonorepoFixture } from './independent-monorepo-fixture';

describe('IndependentRelease', () => {
  it('releases the packages in dependency order', () => {
    const fixture = IndependentMonorepoFixture.synth();
    expect(fixture.release.releases.map((release) => release.id)).toEqual([
      'core',
      'docs',
    ]);
    const names = fixture.stepNames;
    expect(names.indexOf('Publish @example/core')).toBeLessThan(
      names.indexOf('Publish @example/docs')
    );
  });

  it('bumps every package from its own tags and the commits that touch its directory', () => {
    const fixture = IndependentMonorepoFixture.synth(
      {},
      { majorVersion: 1, prerelease: 'rc' }
    );
    const bump = fixture.file('packages/core/.projen/tasks.json').tasks.bump;
    expect(bump.env).toMatchObject({
      RELEASE_TAG_PREFIX: 'core@',
      MAJOR: '1',
      PRERELEASE: 'rc',
    });
    const commits = fixture.file('packages/core/.projen/tasks.json').tasks[
      'bump:releasable-commits'
    ].steps[0].exec as string;
    expect(commits).toContain('feat|fix');
    expect(commits).toContain('-- .');
    expect(fixture.tasks['release:bump'].steps).toEqual([
      {
        name: 'Bump @example/core',
        exec: 'npx projen bump',
        cwd: 'packages/core',
      },
      {
        name: 'Bump @example/docs',
        exec: 'npx projen bump',
        cwd: 'packages/docs',
      },
    ]);
  });

  it('runs the release steps in order in one manually triggered job', () => {
    const fixture = IndependentMonorepoFixture.synth();
    expect(fixture.workflow.on.workflow_dispatch.inputs.dry_run.type).toBe(
      'boolean'
    );
    const order = [
      'Bump versions',
      'Check for new versions',
      'Build',
      'Publish @example/core',
      'Run post-publish tasks of @example/core',
      'Publish @example/docs',
      'Run post-publish tasks of @example/docs',
      'Commit, tag and push',
      'Record the publication',
      'Create GitHub release of @example/core',
      'Create GitHub release of @example/docs',
    ];
    const indices = order.map((name) => fixture.stepNames.indexOf(name));
    expect(indices.every((index) => index >= 0)).toBe(true);
    expect(indices).toEqual([...indices].sort((left, right) => left - right));
  });

  it('publishes a package only when its tag is new, and never on a dry run', () => {
    const fixture = IndependentMonorepoFixture.synth();
    const check = fixture.step('Check for new versions').run as string;
    expect(check).toContain('TAG=$(cat packages/core/dist/releasetag.txt)');
    expect(check).toContain(
      'git ls-remote --exit-code --tags origin "refs/tags/$TAG"'
    );
    expect(check).toContain('echo "core-published=true" >> $GITHUB_OUTPUT');
    expect(fixture.step('Publish @example/core').if).toBe(
      "${{ steps.check.outputs.core-published == 'true' && !inputs.dry_run }}"
    );
    expect(fixture.tasks['release:core:publish'].steps[0].exec).toContain(
      'npm publish "packages/core/dist/js/example-core-$VERSION.tgz" --provenance --access public'
    );
    expect(fixture.tasks['release:core:publish'].shell).toEqual(['bash', '-c']);
  });

  it('commits only what the post-publish tasks wrote, never the versions, and pushes every tag atomically', () => {
    const fixture = IndependentMonorepoFixture.synth({ branch: 'release' });
    const run = fixture.step('Commit, tag and push').run as string;
    const lines = run.split('\n');
    expect(lines[0]).toBe('pnpm exec projen release:unbump');
    expect(run).toContain(
      'git diff --cached --quiet || git commit --message "chore(release): $TAGS"'
    );
    expect(run).toContain(
      'git push --atomic origin HEAD:release $(for TAG in $TAGS; do echo "refs/tags/$TAG"; done)'
    );
    expect(
      fixture.tasks['release:unbump'].steps.map((step: any) => step.cwd)
    ).toEqual(['packages/core', 'packages/docs']);
  });

  it('creates one GitHub release per package with its changelog', () => {
    const fixture = IndependentMonorepoFixture.synth();
    const step = fixture.step('Create GitHub release of @example/docs');
    expect(step.env.TAG).toBe('${{ steps.check.outputs.docs-tag }}');
    expect(step.run).toContain(
      '--notes-file packages/docs/dist/changelog.md --verify-tag $PRERELEASE'
    );
    expect(step.run).toContain('VERSION="${TAG#docs@v}"');
    expect(step.run).toContain(
      'case "$VERSION" in *-*) PRERELEASE=--prerelease ;; *) PRERELEASE= ;; esac'
    );
  });

  it('marks a GitHub release as a pre-release from its version, never from a hyphen in the package name', () => {
    const root = new typescript.TypeScriptProject({
      name: 'example-monorepo',
      defaultReleaseBranch: 'main',
      jest: false,
      release: false,
    });
    const codeStyle = new typescript.TypeScriptProject({
      parent: root,
      outdir: 'packages/code-style',
      name: '@example/code-style',
      defaultReleaseBranch: 'main',
      jest: false,
      release: false,
    });
    const release = new IndependentRelease(root, {
      credentials: GithubCredentials.fromPersonalAccessToken(),
      pnpmVersion: '11.9.0',
    });
    release.addPackage(codeStyle);
    const workflow = parse(
      Testing.synth(root)['.github/workflows/release.yml']
    );
    const step = workflow.jobs.release.steps.find(
      (candidate: { name?: string }) =>
        candidate.name === 'Create GitHub release of @example/code-style'
    );
    const decide = (step.run as string)
      .split('\n')
      .filter((line) => !line.startsWith('gh release create'))
      .concat('printf %s "$PRERELEASE"')
      .join('\n');
    const prerelease = (tag: string): string =>
      execFileSync('bash', ['-c', decide], {
        env: { ...process.env, TAG: tag },
      }).toString();
    expect(prerelease('code-style@v1.0.0')).toBe('');
    expect(prerelease('code-style@v1.0.0-rc.1')).toBe('--prerelease');
  });

  it('publishes with trusted publishing, or with an npm token on request', () => {
    const trusted = IndependentMonorepoFixture.synth();
    expect(trusted.step('Publish @example/core').env).toBeUndefined();
    const token = IndependentMonorepoFixture.synth({
      npmTokenSecret: 'NPM_TOKEN',
    });
    expect(token.step('Publish @example/core').env).toEqual({
      NODE_AUTH_TOKEN: '${{ secrets.NPM_TOKEN }}',
    });
  });

  it('gives each package its own post-publish tasks, follow-up jobs and tag', () => {
    const fixture = IndependentMonorepoFixture.synth();
    const core = fixture.release.forPackage(fixture.core);
    core.addPostPublishTask(fixture.root.addTask('lock'));
    core.addFollowUpJob('knowledge', {
      runsOn: ['ubuntu-latest'],
      permissions: {},
      steps: [{ run: `echo ${core.tagExpression}` }],
    });
    expect(fixture.tasks['release:core:post-publish'].steps).toEqual([
      { spawn: 'lock' },
    ]);
    const job = fixture.workflow.jobs.knowledge;
    expect([job.needs].flat()).toEqual(['release']);
    expect(job.if).toBe("needs.release.outputs.core-published == 'true'");
    expect(job.steps[0].run).toBe('echo ${{ needs.release.outputs.core-tag }}');
    expect(fixture.workflow.jobs.release.outputs['core-tag']).toBe(
      '${{ steps.check.outputs.core-tag }}'
    );
    expect(fixture.workflow.jobs.release.outputs['core-published']).toBe(
      '${{ steps.publication.outputs.core-published }}'
    );
  });

  it('refuses a package that is not part of the release', () => {
    const fixture = IndependentMonorepoFixture.synth();
    expect(() => fixture.release.forPackage(fixture.root)).toThrow(
      /not one of the packages/
    );
  });

  it('keeps the bumped versions when the build synthesizes, and scopes each changelog to its package', () => {
    const fixture = IndependentMonorepoFixture.synth();
    expect(fixture.workflow.jobs.release.env).toEqual({
      CI: 'true',
      RELEASE: 'true',
    });
    const bump = fixture.file('packages/core/.projen/tasks.json').tasks.bump;
    expect(JSON.parse(bump.env.VERSIONRCOPTIONS)).toEqual({ path: '.' });
  });

  it('versions each package on its own, so one can be stable while another is a release candidate', () => {
    const fixture = IndependentMonorepoFixture.synth();
    const root = fixture.root;
    const extra = new typescript.TypeScriptProject({
      parent: root,
      outdir: 'packages/extra',
      name: '@example/extra',
      defaultReleaseBranch: 'main',
      jest: false,
      release: false,
    });
    fixture.release.addPackage(extra, {
      majorVersion: 2,
      prerelease: 'beta',
      releasableTypes: ['feat'],
    });
    const extraBump = fixture.file('packages/extra/.projen/tasks.json').tasks;
    expect(extraBump.bump.env).toMatchObject({
      MAJOR: '2',
      PRERELEASE: 'beta',
    });
    expect(extraBump['bump:releasable-commits'].steps[0].exec).toContain(
      '(feat){1}'
    );
    const coreBump = fixture.file('packages/core/.projen/tasks.json').tasks
      .bump;
    expect(coreBump.env.MAJOR).toBeUndefined();
    expect(coreBump.env.PRERELEASE).toBeUndefined();
  });

  it('refuses a package that joins the release twice, and a release without packages', () => {
    const fixture = IndependentMonorepoFixture.synth();
    expect(() => fixture.release.addPackage(fixture.core)).toThrow(
      '@example/core is already one of the packages of the release.'
    );
    const root = new typescript.TypeScriptProject({
      name: 'empty',
      defaultReleaseBranch: 'main',
      jest: false,
      release: false,
    });
    new IndependentRelease(root, {
      credentials: GithubCredentials.fromPersonalAccessToken(),
      pnpmVersion: '11.9.0',
    });
    expect(() => Testing.synth(root)).toThrow(
      'IndependentRelease has no packages to release.'
    );
  });
});
