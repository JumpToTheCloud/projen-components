import { UnifiedRelease } from '@jttc/projen-release';
import { GithubCredentials } from 'projen/lib/github';
import { describe, expect, it } from 'vitest';
import { DocsSiteFixture } from './docs-site-fixture';
import { DocsPublishing } from '../src';

class PublishedDocsFixture {
  public static synth(prepare = false): PublishedDocsFixture {
    const site = DocsSiteFixture.synth();
    site.root.package.addField('private', true);
    const release = new UnifiedRelease(site.root, {
      packages: [],
      credentials: GithubCredentials.fromPersonalAccessToken(),
      pnpmVersion: '11.9.0',
    });
    new DocsPublishing(site.root, {
      docs: site.docs,
      release,
      pnpmVersion: '11.9.0',
      nodeVersion: '24',
      prepareSteps: prepare
        ? [{ name: 'Bundle the CLI', run: 'pnpm exec projen bundle' }]
        : undefined,
    });
    return new PublishedDocsFixture(site);
  }

  private constructor(public readonly site: DocsSiteFixture) {}

  public job(workflow: string): any {
    return this.site.workflow(workflow).jobs.docs;
  }

  public stepNames(workflow: string): string[] {
    return this.job(workflow).steps.map((step: { name?: string }) => step.name);
  }
}

describe('DocsPublishing', () => {
  it('deploys the site of a release to GitHub Pages once it was published', () => {
    const fixture = PublishedDocsFixture.synth();
    const job = fixture.job('release');
    expect([job.needs].flat()).toEqual(['release']);
    expect(job.if).toBe("needs.release.outputs.published == 'true'");
    expect(job.permissions).toEqual({
      contents: 'read',
      pages: 'write',
      'id-token': 'write',
    });
    expect(job.environment.name).toBe('github-pages');
    expect(job.steps[0].with.ref).toBe(UnifiedRelease.TAG_EXPRESSION);
    expect(fixture.stepNames('release')).toEqual([
      'Checkout',
      'Setup pnpm',
      'Setup Node.js',
      'Install dependencies',
      'Build the documentation',
      'Configure GitHub Pages',
      'Upload the site',
      'Deploy to GitHub Pages',
    ]);
  });

  it('builds the site with the token that changelogs read the releases with', () => {
    const fixture = PublishedDocsFixture.synth();
    const build = fixture
      .job('release')
      .steps.find(
        (step: { name?: string }) => step.name === 'Build the documentation'
      );
    expect(build.run).toBe('pnpm exec projen site:build');
    expect(build['working-directory']).toBe('docs');
    expect(build.env).toEqual({ GITHUB_TOKEN: '${{ secrets.GITHUB_TOKEN }}' });
    const upload = fixture
      .job('release')
      .steps.find((step: { name?: string }) => step.name === 'Upload the site');
    expect(upload.with.path).toBe('docs/dist');
  });

  it('runs the prepare steps before the site is built', () => {
    const fixture = PublishedDocsFixture.synth(true);
    const names = fixture.stepNames('release');
    expect(names.indexOf('Bundle the CLI')).toBe(
      names.indexOf('Build the documentation') - 1
    );
  });

  it('deploys the site of any tag or branch on demand', () => {
    const fixture = PublishedDocsFixture.synth();
    const workflow = fixture.site.workflow('docs');
    expect(workflow.on.workflow_dispatch.inputs.ref.required).toBe(true);
    expect(fixture.job('docs').steps[0].with.ref).toBe('${{ inputs.ref }}');
  });
});
