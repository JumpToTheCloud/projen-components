import { GithubCredentials, WorkflowSteps } from 'projen/lib/github';
import { JobStep } from 'projen/lib/github/workflows-model';

/**
 * The first steps of a release job: credentials, a full checkout, the git identity of the bot,
 * pnpm, Node.js with the npm registry, the npm that trusted publishing needs, and the workspace
 * dependencies.
 */
export class ReleaseJobSetup {
  /**
   * Version of `pnpm/action-setup`.
   */
  public static readonly PNPM_ACTION = 'pnpm/action-setup@v6.1.1';

  /**
   * Version of `actions/setup-node`.
   */
  public static readonly NODE_ACTION = 'actions/setup-node@v7.2.0';

  /**
   * @param credentials credentials that push the release commit and tags
   * @param nodeVersion Node.js version of the job
   * @param pnpmVersion pnpm version of the job
   */
  public constructor(
    private readonly credentials: GithubCredentials,
    private readonly nodeVersion: string,
    private readonly pnpmVersion: string
  ) {}

  /**
   * Returns the setup steps, in order.
   */
  public steps(): JobStep[] {
    return [
      ...this.credentials.setupSteps,
      WorkflowSteps.checkout({
        with: { fetchDepth: 0, token: this.credentials.tokenRef },
      }),
      WorkflowSteps.setupGitIdentity({
        gitIdentity: {
          name: 'github-actions[bot]',
          email: '41898282+github-actions[bot]@users.noreply.github.com',
        },
      }),
      {
        name: 'Setup pnpm',
        uses: ReleaseJobSetup.PNPM_ACTION,
        with: { version: this.pnpmVersion },
      },
      {
        name: 'Setup Node.js',
        uses: ReleaseJobSetup.NODE_ACTION,
        with: {
          'node-version': this.nodeVersion,
          'registry-url': 'https://registry.npmjs.org',
        },
      },
      {
        name: 'Update npm for trusted publishing',
        run: 'npm install --global npm@latest',
      },
      { name: 'Install dependencies', run: 'pnpm install --frozen-lockfile' },
    ];
  }
}
