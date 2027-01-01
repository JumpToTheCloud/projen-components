import { Component, Task } from 'projen';
import { GithubWorkflow } from 'projen/lib/github';
import { JobPermission, JobStep } from 'projen/lib/github/workflows-model';
import { KnowledgePublishing } from './knowledge-publishing';
import { ComponentsMonorepo } from '../packages/monorepo/src';

/**
 * Checks on every pull request that every concept of every bundle of the repository is reviewed.
 *
 * A release publishes a bundle only when a person has reviewed each of its concepts, but a build
 * never requires a review. The `knowledge` workflow closes that gap: its check "Every concept is
 * reviewed" validates every bundle strictly and fails for every concept without a current
 * `verified` entry from a `human:` id, so once the check is required, `main` only holds reviewed
 * knowledge. The `knowledge:review` task runs the same check locally.
 */
export class KnowledgeReview extends Component {
  /**
   * Name of the workflow that reviews the knowledge.
   */
  public static readonly WORKFLOW_NAME = 'knowledge';

  /**
   * Name of the check that a ruleset can require.
   */
  public static readonly CHECK_NAME = 'Every concept is reviewed';

  /**
   * Task that validates every bundle and fails for every concept no person has reviewed.
   */
  public readonly task: Task;

  /**
   * The bundles checked, as paths from the root of the repository.
   */
  public readonly bundles: string[] = [];

  /**
   * @param root the root of the repository
   * @param nodeVersion the Node.js version of the workflow
   */
  public constructor(
    root: ComponentsMonorepo,
    private readonly nodeVersion: string
  ) {
    super(root);
    this.task = root.addTask('knowledge:review', {
      description:
        'Validate every OKF bundle strictly and fail for every concept no person has reviewed',
    });
  }

  /**
   * Adds a bundle to the review.
   *
   * @param directory the directory of the bundle, from the root of the repository
   */
  public addBundle(directory: string): void {
    this.bundles.push(directory);
    this.task.exec(this.command(directory));
  }

  /**
   * Adds the workflow, once every bundle is known.
   */
  public override preSynthesize(): void {
    const github = (this.project as ComponentsMonorepo).github;
    if (!github || this.bundles.length === 0) {
      return;
    }
    const workflow = new GithubWorkflow(github, KnowledgeReview.WORKFLOW_NAME);
    workflow.on({
      pullRequest: {},
      push: { branches: ['main'] },
      workflowDispatch: {},
    });
    const steps: JobStep[] = [
      {
        name: 'Checkout',
        uses: KnowledgePublishing.CHECKOUT_ACTION,
        with: { 'persist-credentials': false },
      },
      {
        name: 'Setup Node.js',
        uses: KnowledgePublishing.NODE_ACTION,
        with: { 'node-version': this.nodeVersion },
      },
      ...this.bundles.map((directory) => ({
        name: `Check ${directory}/`,
        run: this.command(directory),
      })),
    ];
    workflow.addJob('review', {
      name: KnowledgeReview.CHECK_NAME,
      runsOn: ['ubuntu-latest'],
      permissions: { contents: JobPermission.READ },
      steps,
    });
  }

  private command(directory: string): string {
    return `npx --yes okfpm@${KnowledgePublishing.OKFPM_VERSION} validate ${directory} --strict --require-reviewed`;
  }
}
