import { afterEach, describe, expect, it } from 'vitest';
import { RepositoryFixture } from './repository-fixture';
import { KnowledgePublishing, KnowledgeReview } from '../../projenrc';

const VALIDATE = `npx --yes okfpm@${KnowledgePublishing.OKFPM_VERSION} validate`;

describe('KnowledgeReview', () => {
  const fixtures: RepositoryFixture[] = [];
  const create = (): RepositoryFixture => {
    const fixture = RepositoryFixture.create();
    fixtures.push(fixture);
    return fixture;
  };
  afterEach(() => {
    fixtures.splice(0).forEach((fixture) => fixture.remove());
  });

  it('checks on every pull request and on main that every concept is reviewed', () => {
    const fixture = create().writeBundle('core', []);
    fixture.addPackage('core');
    const workflow = fixture.knowledgeWorkflow;
    expect(workflow.name).toBe(KnowledgeReview.WORKFLOW_NAME);
    expect(workflow.on).toEqual({
      pull_request: {},
      push: { branches: ['main'] },
      workflow_dispatch: {},
    });
    expect(workflow.jobs.review.name).toBe(KnowledgeReview.CHECK_NAME);
    expect(workflow.jobs.review.permissions).toEqual({ contents: 'read' });
    expect(workflow.jobs.review.steps[0].with['persist-credentials']).toBe(
      false
    );
  });

  it('reviews every bundle, published or not, strictly', () => {
    const fixture = create()
      .writeBundle('core', ['x-okfpm-repository: ghcr.io/example/core'])
      .writeBundle('local', []);
    fixture.addPackage('core');
    fixture.addPackage('local', { release: false });
    const runs = fixture.knowledgeWorkflow.jobs.review.steps
      .map((step: any) => step.run)
      .filter(Boolean);
    expect(runs).toEqual([
      `${VALIDATE} packages/core/knowledge --strict --require-reviewed`,
      `${VALIDATE} packages/local/knowledge --strict --require-reviewed`,
    ]);
    expect(
      fixture.tasks['knowledge:review'].steps.map((step: any) => step.exec)
    ).toEqual(runs);
  });

  it('adds no workflow to a repository without bundles', () => {
    const fixture = create();
    fixture.addPackage('core');
    expect(fixture.knowledgeWorkflow).toBeUndefined();
  });
});
