import { javascript, typescript } from 'projen';
import { ComponentsMonorepo } from './components-monorepo';
import { Toolchain } from './toolchain';
import { CodeStyle } from '../packages/code-style/src';
import { PackageRelease } from '../packages/release/src';
import { Vitest } from '../packages/vitest/src';

/**
 * Options for a {@link ComponentPackage}.
 */
export interface ComponentPackageOptions {
  /**
   * The root of the monorepo.
   */
  readonly parent: ComponentsMonorepo;

  /**
   * Directory of the package below `packages/`, which also names it: `@jttc/projen-<directory>`.
   */
  readonly directory: string;

  /**
   * One-sentence description of the package, shown on npm.
   */
  readonly description: string;

  /**
   * npm keywords of the package, besides `projen`.
   *
   * @default []
   */
  readonly keywords?: string[];

  /**
   * Runtime dependencies of the package, such as other packages of the workspace.
   *
   * @default []
   */
  readonly deps?: string[];

  /**
   * Development dependencies of the package.
   *
   * @default []
   */
  readonly devDeps?: string[];

  /**
   * Whether the package is released on its own, with its own version, tag and changelog.
   *
   * @default true
   */
  readonly release?: boolean;

  /**
   * The only major version released of the package.
   *
   * @default - any major version, starting at 0.0.0
   */
  readonly majorVersion?: number;

  /**
   * Pre-release identifier of every version of the package, such as `rc`.
   *
   * @default - stable releases
   */
  readonly prerelease?: string;
}

/**
 * A package of projen components, published to npm as `@jttc/projen-<directory>`.
 *
 * projen and constructs are peer dependencies, so the components run with the projen of the
 * project that uses them. Every package is tested with Vitest, follows the shared code style and,
 * unless `release` is false, joins the release of the monorepo with its own versioning.
 */
export class ComponentPackage extends typescript.TypeScriptProject {
  /**
   * npm scope of every package of the repository.
   */
  public static readonly SCOPE = '@jttc';

  /**
   * Directory of the OKF bundle of every package, kept out of its npm tarball.
   */
  public static readonly KNOWLEDGE_DIRECTORY = 'knowledge';

  /**
   * The release of the package, unless it is not released.
   */
  public readonly packageRelease?: PackageRelease;

  /**
   * @param options the package options
   */
  public constructor(options: ComponentPackageOptions) {
    super({
      parent: options.parent,
      outdir: `packages/${options.directory}`,
      name: `${ComponentPackage.SCOPE}/projen-${options.directory}`,
      description: options.description,
      keywords: ['projen', ...(options.keywords ?? [])],
      license: 'Apache-2.0',
      repository: options.parent.repository,
      repositoryDirectory: `packages/${options.directory}`,
      defaultReleaseBranch: 'main',
      packageManager: javascript.NodePackageManager.PNPM,
      pnpmVersion: Toolchain.PNPM_VERSION,
      typescriptVersion: Toolchain.TYPESCRIPT_VERSION,
      minNodeVersion: Toolchain.MIN_NODE_VERSION,
      sampleCode: false,
      release: false,
      jest: false,
      prettier: true,
      npmAccess: javascript.NpmAccess.PUBLIC,
      peerDeps: [
        `projen@${Toolchain.PROJEN_RANGE}`,
        `constructs@${Toolchain.CONSTRUCTS_RANGE}`,
      ],
      devDeps: [
        `constructs@${Toolchain.CONSTRUCTS_RANGE}`,
        ...(options.devDeps ?? []),
      ],
      deps: options.deps,
      tsconfig: {
        compilerOptions: {
          types: ['node'],
        },
      },
    });
    this.npmignore?.exclude(`/${ComponentPackage.KNOWLEDGE_DIRECTORY}/`);
    new Vitest(this);
    new CodeStyle(this);
    if (options.release ?? true) {
      this.packageRelease = options.parent.independentRelease.addPackage(this, {
        majorVersion: options.majorVersion,
        prerelease: options.prerelease,
      });
    }
  }
}
