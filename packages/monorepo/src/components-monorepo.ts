import { javascript, typescript } from 'projen';
import { GithubCredentials, PullRequestLintTrigger } from 'projen/lib/github';
import { AppPermission } from 'projen/lib/github/workflows-model';
import { UpgradeDependenciesSchedule } from 'projen/lib/javascript';
import { Toolchain, ToolchainOptions } from './toolchain';

/**
 * Options for a {@link ComponentsMonorepo}. It also accepts the options of a projen
 * `TypeScriptProject`, except the versions of its tools, which come from `toolchain`.
 */
export interface ComponentsMonorepoOptions extends Omit<
  typescript.TypeScriptProjectOptions,
  | 'defaultReleaseBranch'
  | 'description'
  | 'repository'
  | 'pnpmVersion'
  | 'typescriptVersion'
  | 'minNodeVersion'
  | 'workflowNodeVersion'
> {
  /**
   * One-sentence description of the repository.
   */
  readonly description: string;

  /**
   * Source repository URL, shared by every package.
   */
  readonly repository: string;

  /**
   * npm scope of every package, such as `@example`.
   */
  readonly scope: string;

  /**
   * Prefix of the name of every package, after the scope: a package in `packages/vitest/` is
   * `<scope>/<packagePrefix>vitest`.
   *
   * @default "projen-"
   */
  readonly packagePrefix?: string;

  /**
   * Directory of the packages, the pnpm workspace.
   *
   * @default "packages"
   */
  readonly packagesDirectory?: string;

  /**
   * Versions of the tools of the root and every package.
   *
   * @default - the defaults of Toolchain
   */
  readonly toolchain?: ToolchainOptions;

  /**
   * Credentials of the workflows that push to the repository.
   *
   * @default - a GitHub App that can write contents and pull requests
   */
  readonly credentials?: GithubCredentials;

  /**
   * Dependencies whose install scripts pnpm runs, or refuses with `false`.
   *
   * @default { "@parcel/watcher": false, esbuild: true }
   */
  readonly allowBuilds?: Record<string, boolean>;

  /**
   * Branch the repository releases from.
   *
   * @default "main"
   */
  readonly defaultReleaseBranch?: string;
}

/**
 * The private root of a pnpm monorepo of projen component packages.
 *
 * It owns the pnpm workspace, the configuration in `projenrc/` and the GitHub workflows. Its
 * build type-checks that configuration and then builds every package in dependency order. It has
 * no opinion on tests, code style or releases: compose them in a subclass in `projenrc/`.
 */
export class ComponentsMonorepo extends typescript.TypeScriptProject {
  /**
   * Conventional Commits types accepted in the titles of pull requests.
   */
  public static readonly PULL_REQUEST_TYPES = [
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
  ];

  /**
   * Source repository URL, shared by every package.
   */
  public readonly repository: string;

  /**
   * npm scope of every package.
   */
  public readonly scope: string;

  /**
   * Prefix of the name of every package, after the scope.
   */
  public readonly packagePrefix: string;

  /**
   * Directory of the packages.
   */
  public readonly packagesDirectory: string;

  /**
   * Versions of the tools of the root and every package.
   */
  public readonly toolchain: Toolchain;

  /**
   * Credentials of the workflows that push to the repository.
   */
  public readonly credentials: GithubCredentials;

  /**
   * Branch the repository releases from, shared by every package.
   */
  public readonly defaultReleaseBranch: string;

  /**
   * @param options the project options
   */
  public constructor(options: ComponentsMonorepoOptions) {
    const toolchain = new Toolchain(options.toolchain);
    const credentials =
      options.credentials ??
      GithubCredentials.fromApp({
        permissions: {
          pullRequests: AppPermission.WRITE,
          contents: AppPermission.WRITE,
        },
      });
    const packagesDirectory = options.packagesDirectory ?? 'packages';
    const defaultReleaseBranch = options.defaultReleaseBranch ?? 'main';
    super({
      license: 'Apache-2.0',
      projenrcTs: true,
      srcdir: 'projenrc',
      sampleCode: false,
      release: false,
      jest: false,
      depsUpgrade: true,
      depsUpgradeOptions: {
        workflowOptions: { schedule: UpgradeDependenciesSchedule.WEEKLY },
      },
      githubOptions: {
        mergify: false,
        projenCredentials: credentials,
        pullRequestLintOptions: {
          trigger: PullRequestLintTrigger.PULL_REQUEST,
          semanticTitleOptions: {
            types: ComponentsMonorepo.PULL_REQUEST_TYPES,
          },
        },
      },
      tsconfig: {
        compilerOptions: {
          rootDir: '.',
          types: ['node'],
        },
      },
      ...options,
      defaultReleaseBranch,
      packageManager: javascript.NodePackageManager.PNPM,
      pnpmVersion: toolchain.pnpmVersion,
      typescriptVersion: toolchain.typescriptVersion,
      minNodeVersion: toolchain.minNodeVersion,
      workflowNodeVersion: toolchain.workflowNodeVersion,
      devDeps: [
        `constructs@${toolchain.constructsRange}`,
        ...(options.devDeps ?? []),
      ],
      pnpmOptions: {
        ...options.pnpmOptions,
        workspaceYamlOptions: {
          ...options.pnpmOptions?.workspaceYamlOptions,
          packages: [`${packagesDirectory}/*`],
          allowBuilds: options.allowBuilds ?? {
            '@parcel/watcher': false,
            esbuild: true,
          },
        },
      },
    });
    this.repository = options.repository;
    this.scope = options.scope;
    this.packagePrefix = options.packagePrefix ?? 'projen-';
    this.packagesDirectory = packagesDirectory;
    this.toolchain = toolchain;
    this.credentials = credentials;
    this.defaultReleaseBranch = defaultReleaseBranch;
    this.package.addField('private', true);

    this.compileTask.reset();
    this.compileTask.exec('tsc --noEmit', {
      name: 'Type-check the repository configuration',
    });
    this.packageTask.reset();
    this.postCompileTask.exec(
      'pnpm --recursive --workspace-concurrency=1 run build',
      { name: 'Build every package in dependency order' }
    );
  }
}
