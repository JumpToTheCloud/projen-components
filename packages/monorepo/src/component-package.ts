import { javascript, typescript } from 'projen';
import { ComponentsMonorepo } from './components-monorepo';

/**
 * Options for a {@link ComponentPackage}. It also accepts the options of a projen
 * `TypeScriptProject`, except those the monorepo decides: its name, location, repository and the
 * versions of its tools.
 */
export interface ComponentPackageOptions extends Omit<
  typescript.TypeScriptProjectOptions,
  | 'name'
  | 'parent'
  | 'outdir'
  | 'defaultReleaseBranch'
  | 'description'
  | 'repository'
  | 'repositoryDirectory'
  | 'pnpmVersion'
  | 'typescriptVersion'
  | 'workflowNodeVersion'
> {
  /**
   * The root of the monorepo.
   */
  readonly parent: ComponentsMonorepo;

  /**
   * Directory of the package below the packages directory, which also names it:
   * `<scope>/<packagePrefix><directory>`.
   */
  readonly directory: string;

  /**
   * One-sentence description of the package, shown on npm.
   */
  readonly description: string;

  /**
   * Directory of the package that is never published to npm, such as the OKF bundle that
   * describes it.
   *
   * @default "knowledge"
   */
  readonly knowledgeDirectory?: string;
}

/**
 * A package of projen components in a {@link ComponentsMonorepo}, published to npm as
 * `<scope>/<packagePrefix><directory>`.
 *
 * projen and constructs are peer dependencies, so the components run with the projen of the
 * project that uses them. Its npm page links to its directory in the repository and to the issues
 * of the repository. It has no opinion on tests, code style or releases: compose them in a
 * subclass in `projenrc/`.
 */
export class ComponentPackage extends typescript.TypeScriptProject {
  /**
   * Default directory of a package that is never published.
   */
  public static readonly KNOWLEDGE_DIRECTORY = 'knowledge';

  /**
   * Directory of the package below the packages directory.
   */
  public readonly directory: string;

  /**
   * @param options the package options
   */
  public constructor(options: ComponentPackageOptions) {
    const monorepo = options.parent;
    const toolchain = monorepo.toolchain;
    const outdir = `${monorepo.packagesDirectory}/${options.directory}`;
    const repository = monorepo.repository.replace(/\.git$/, '');
    super({
      homepage: `${repository}/tree/${monorepo.defaultReleaseBranch}/${outdir}#readme`,
      bugsUrl: `${repository}/issues`,
      license: monorepo.package.license,
      sampleCode: false,
      release: false,
      jest: false,
      npmAccess: javascript.NpmAccess.PUBLIC,
      minNodeVersion: toolchain.minNodeVersion,
      tsconfig: {
        compilerOptions: {
          types: ['node'],
        },
      },
      ...options,
      name: `${monorepo.scope}/${monorepo.packagePrefix}${options.directory}`,
      outdir,
      defaultReleaseBranch: monorepo.defaultReleaseBranch,
      repository: monorepo.repository,
      repositoryDirectory: outdir,
      packageManager: javascript.NodePackageManager.PNPM,
      pnpmVersion: toolchain.pnpmVersion,
      typescriptVersion: toolchain.typescriptVersion,
      keywords: ['projen', ...(options.keywords ?? [])],
      peerDeps: [
        `projen@${toolchain.projenRange}`,
        `constructs@${toolchain.constructsRange}`,
        ...(options.peerDeps ?? []),
      ],
      devDeps: [
        `constructs@${toolchain.constructsRange}`,
        ...(options.devDeps ?? []),
      ],
    });
    this.directory = options.directory;
    this.npmignore?.exclude(
      `/${options.knowledgeDirectory ?? ComponentPackage.KNOWLEDGE_DIRECTORY}/`
    );
  }
}
