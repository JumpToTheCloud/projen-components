import { javascript, typescript } from 'projen';
import { GithubCredentials, PullRequestLintTrigger } from 'projen/lib/github';
import { AppPermission } from 'projen/lib/github/workflows-model';
import { UpgradeDependenciesSchedule } from 'projen/lib/javascript';
import { Toolchain } from './toolchain';
import { CodeStyle } from '../packages/code-style/src';
import { IndependentRelease } from '../packages/release/src';

/**
 * Options for the {@link ComponentsMonorepo}.
 */
export interface ComponentsMonorepoOptions {
  /**
   * Source repository URL.
   */
  readonly repository: string;

  /**
   * One-sentence description of the repository.
   */
  readonly description: string;
}

/**
 * The private root of the monorepo of projen component packages.
 *
 * It owns the pnpm workspace, the shared tooling, the configuration in `projenrc/` and the
 * GitHub workflows. Its build type-checks the configuration and then builds every package of
 * `packages/` in order. Its {@link IndependentRelease} releases every package that joins it, each
 * with its own version.
 */
export class ComponentsMonorepo extends typescript.TypeScriptProject {
  /**
   * Credentials of the GitHub App used by the workflows that push to the repository.
   */
  public readonly credentials: GithubCredentials;

  /**
   * Source repository URL, shared by every package.
   */
  public readonly repository: string;

  /**
   * The release of the packages, each with its own version, tag and changelog.
   */
  public readonly independentRelease: IndependentRelease;

  /**
   * @param options the project options
   */
  public constructor(options: ComponentsMonorepoOptions) {
    const credentials = GithubCredentials.fromApp({
      permissions: {
        pullRequests: AppPermission.WRITE,
        contents: AppPermission.WRITE,
      },
    });
    super({
      name: 'projen-components-monorepo',
      description: options.description,
      license: 'Apache-2.0',
      repository: options.repository,
      defaultReleaseBranch: 'main',
      packageManager: javascript.NodePackageManager.PNPM,
      pnpmVersion: Toolchain.PNPM_VERSION,
      typescriptVersion: Toolchain.TYPESCRIPT_VERSION,
      minNodeVersion: Toolchain.MIN_NODE_VERSION,
      workflowNodeVersion: Toolchain.WORKFLOW_NODE_VERSION,
      projenrcTs: true,
      srcdir: 'projenrc',
      sampleCode: false,
      release: false,
      jest: false,
      prettier: true,
      devDeps: [`constructs@${Toolchain.CONSTRUCTS_RANGE}`],
      pnpmOptions: {
        workspaceYamlOptions: {
          packages: ['packages/*'],
          allowBuilds: { '@parcel/watcher': false, esbuild: true },
        },
      },
      tsconfig: {
        compilerOptions: {
          rootDir: '.',
          types: ['node'],
        },
      },
      depsUpgrade: true,
      depsUpgradeOptions: {
        workflowOptions: {
          schedule: UpgradeDependenciesSchedule.WEEKLY,
        },
      },
      githubOptions: {
        mergify: false,
        projenCredentials: credentials,
        pullRequestLintOptions: {
          trigger: PullRequestLintTrigger.PULL_REQUEST,
          semanticTitleOptions: {
            types: [
              'feat',
              'fix',
              'chore',
              'docs',
              'style',
              'refactor',
              'test',
              'revert',
              'build',
              'perf',
              'ci',
            ],
          },
        },
      },
    });
    this.credentials = credentials;
    this.repository = options.repository;
    this.package.addField('private', true);

    this.compileTask.reset();
    this.compileTask.exec('tsc --noEmit', {
      name: 'Type-check the repository configuration',
    });
    this.packageTask.reset();

    this.postCompileTask.exec(
      'pnpm --recursive --workspace-concurrency=1 run build',
      { name: 'Build every package' }
    );

    new CodeStyle(this);
    this.independentRelease = new IndependentRelease(this, {
      credentials,
      pnpmVersion: Toolchain.PNPM_VERSION,
      nodeVersion: Toolchain.WORKFLOW_NODE_VERSION,
    });
  }
}
