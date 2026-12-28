import { posix } from 'node:path';
import { IReleaseLifecycle, ReleaseJobSetup } from '@jttc/projen-release';
import { Component, javascript } from 'projen';
import { GithubWorkflow, WorkflowSteps } from 'projen/lib/github';
import { Job, JobPermission, JobStep } from 'projen/lib/github/workflows-model';
import { StarlightChangelogs } from './starlight-changelogs';
import { StarlightDocsProject } from './starlight-docs-project';

/**
 * Options for the {@link DocsPublishing} component.
 */
export interface DocsPublishingOptions {
  /**
   * The documentation site.
   */
  readonly docs: StarlightDocsProject;

  /**
   * The release after which the documentation of the new tag is published: a release of the
   * whole repository or of one package.
   */
  readonly release: IReleaseLifecycle;

  /**
   * pnpm version of the jobs.
   */
  readonly pnpmVersion: string;

  /**
   * Node.js version of the jobs, which must satisfy Astro.
   */
  readonly nodeVersion: string;

  /**
   * Steps that run after the dependencies are installed and before the site is built, such as
   * one that builds a package the site documents.
   *
   * @default []
   */
  readonly prepareSteps?: JobStep[];

  /**
   * Name of the workflow that publishes the documentation on demand.
   *
   * @default "docs"
   */
  readonly workflowName?: string;
}

/**
 * Publishes a documentation site to GitHub Pages.
 *
 * A follow-up job of the release builds the site of the new tag and deploys it with the GitHub
 * Pages actions, replacing the previous one, and the `docs` workflow publishes the site of any tag
 * or branch on demand. The site is built with the `GITHUB_TOKEN` of the job, which a changelog of
 * the site reads the GitHub releases with. GitHub Pages must deploy from GitHub Actions.
 */
export class DocsPublishing extends Component {
  /**
   * Name of the GitHub environment of the deployments.
   */
  public static readonly ENVIRONMENT = 'github-pages';

  /**
   * The workflow that publishes the documentation on demand.
   */
  public readonly workflow?: GithubWorkflow;

  private readonly options: DocsPublishingOptions;

  /**
   * @param root the root project of the repository
   * @param options the publishing options
   */
  public constructor(
    root: javascript.NodeProject,
    options: DocsPublishingOptions
  ) {
    super(root);
    this.options = options;
    const jobId = options.workflowName ?? 'docs';
    options.release.addFollowUpJob(
      jobId,
      this.job(options.release.tagExpression)
    );
    if (root.github) {
      this.workflow = new GithubWorkflow(root.github, jobId);
      this.workflow.on({
        workflowDispatch: {
          inputs: {
            ref: {
              description:
                'Tag or branch whose documentation to publish, usually the latest release tag',
              required: true,
              type: 'string',
            },
          },
        },
      });
      this.workflow.addJob(jobId, this.job('${{ inputs.ref }}'));
    }
  }

  private job(ref: string): Job {
    const docs = posix.relative(this.project.outdir, this.options.docs.outdir);
    return {
      runsOn: ['ubuntu-latest'],
      permissions: {
        contents: JobPermission.READ,
        pages: JobPermission.WRITE,
        idToken: JobPermission.WRITE,
      },
      environment: {
        name: DocsPublishing.ENVIRONMENT,
        url: '${{ steps.deployment.outputs.page_url }}',
      },
      concurrency: 'docs-pages',
      env: { CI: 'true' },
      steps: [
        WorkflowSteps.checkout({ with: { ref, fetchDepth: 0 } }),
        {
          name: 'Setup pnpm',
          uses: ReleaseJobSetup.PNPM_ACTION,
          with: { version: this.options.pnpmVersion },
        },
        {
          name: 'Setup Node.js',
          uses: ReleaseJobSetup.NODE_ACTION,
          with: { 'node-version': this.options.nodeVersion },
        },
        { name: 'Install dependencies', run: 'pnpm install --frozen-lockfile' },
        ...(this.options.prepareSteps ?? []),
        {
          name: 'Build the documentation',
          workingDirectory: docs,
          env: {
            [StarlightChangelogs.TOKEN_VARIABLE]: '${{ secrets.GITHUB_TOKEN }}',
          },
          run: `pnpm exec projen ${this.options.docs.siteBuildTask.name}`,
        },
        {
          name: 'Configure GitHub Pages',
          uses: 'actions/configure-pages@v6.0.0',
        },
        {
          name: 'Upload the site',
          uses: 'actions/upload-pages-artifact@v5.0.1',
          with: {
            path: posix.join(docs, StarlightDocsProject.OUTPUT_DIRECTORY),
          },
        },
        {
          id: 'deployment',
          name: 'Deploy to GitHub Pages',
          uses: 'actions/deploy-pages@v5.0.1',
        },
      ],
    };
  }
}
