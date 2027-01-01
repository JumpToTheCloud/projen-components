import { afterEach, describe, expect, it } from 'vitest';
import { RepositoryFixture } from './repository-fixture';
import { KnowledgePublishing } from '../../projenrc';

const REPOSITORY = 'ghcr.io/example/projen-core-knowledge';

describe('KnowledgePublishing', () => {
  const fixtures: RepositoryFixture[] = [];
  const create = (): RepositoryFixture => {
    const fixture = RepositoryFixture.create();
    fixtures.push(fixture);
    return fixture;
  };
  afterEach(() => {
    fixtures.splice(0).forEach((fixture) => fixture.remove());
  });

  it('publishes the bundle of a package once the package is published', () => {
    const fixture = create().writeBundle('core', [
      `x-okfpm-repository: "${REPOSITORY}"`,
    ]);
    const core = fixture.addPackage('core');
    expect(core.knowledgePublishing?.repository).toBe(REPOSITORY);
    const job = fixture.releaseJobs['core-knowledge'];
    expect([job.needs].flat()).toEqual(['release']);
    expect(job.if).toBe("needs.release.outputs.core-published == 'true'");
    expect(job.permissions).toEqual({
      contents: 'read',
      packages: 'write',
      'id-token': 'write',
    });
    expect(job.steps[0].with.ref).toBe('${{ needs.release.outputs.core-tag }}');
  });

  it('pushes only a valid bundle whose concepts are reviewed, under the version of the package', () => {
    const fixture = create().writeBundle('core', [
      `x-okfpm-repository: ${REPOSITORY}`,
    ]);
    fixture.addPackage('core');
    const push = fixture.releaseJobs['core-knowledge'].steps.find(
      (step: { name: string }) =>
        step.name === 'Publish packages/core/knowledge/'
    );
    expect(push.env).toMatchObject({
      TAG: '${{ needs.release.outputs.core-tag }}',
      OKFPM_REGISTRY_HOST: 'ghcr.io',
      OKFPM_REGISTRY_PASSWORD: '${{ secrets.GITHUB_TOKEN }}',
    });
    expect(push.run.split('\n')).toEqual([
      'VERSION="${TAG#core@v}"',
      `npx --yes okfpm@${KnowledgePublishing.OKFPM_VERSION} push packages/core/knowledge --tag "$VERSION" --strict --require-reviewed`,
    ]);
  });

  it('signs the pushed digest with keyless cosign', () => {
    const fixture = create().writeBundle('core', [
      `x-okfpm-repository: "${REPOSITORY}"`,
    ]);
    fixture.addPackage('core');
    const steps = fixture.releaseJobs['core-knowledge'].steps;
    expect(steps.map((step: { name: string }) => step.name)).toEqual([
      'Checkout',
      'Setup Node.js',
      'Install cosign',
      'Publish packages/core/knowledge/',
      'Sign packages/core/knowledge/',
    ]);
    const sign: string = steps[4].run;
    expect(sign).toContain(`inspect "${REPOSITORY}:$VERSION" --json`);
    expect(sign).toContain(
      `cosign sign --yes --registry-username "$OKFPM_REGISTRY_USERNAME" --registry-password "$OKFPM_REGISTRY_PASSWORD" "${REPOSITORY}@$DIGEST"`
    );
  });

  it('never writes a credential to the disk of the runner', () => {
    const fixture = create().writeBundle('core', [
      `x-okfpm-repository: "${REPOSITORY}"`,
    ]);
    fixture.addPackage('core');
    const steps = fixture.releaseJobs['core-knowledge'].steps;
    expect(steps[0].with['persist-credentials']).toBe(false);
    expect(
      steps.map((step: { run?: string }) => step.run ?? '').join('\n')
    ).not.toContain('login');
  });

  it('never publishes a bundle that is local only, nor the bundle of a package that is not released', () => {
    const fixture = create()
      .writeBundle('core', ['title: "Local"'])
      .writeBundle('docs', [`x-okfpm-repository: "${REPOSITORY}"`]);
    expect(fixture.addPackage('core').knowledgePublishing).toBeUndefined();
    expect(
      fixture.addPackage('docs', { release: false }).knowledgePublishing
    ).toBeUndefined();
    expect(fixture.addPackage('plain').knowledgePublishing).toBeUndefined();
    expect(Object.keys(fixture.releaseJobs)).toEqual(['release']);
  });
});
