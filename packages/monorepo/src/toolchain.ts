/**
 * Versions of the tools of a {@link ComponentsMonorepo}, shared by its root and every package.
 */
export interface ToolchainOptions {
  /**
   * TypeScript version of every project.
   *
   * @default Toolchain.TYPESCRIPT_VERSION
   */
  readonly typescriptVersion?: string;

  /**
   * pnpm version of every project and workflow.
   *
   * @default Toolchain.PNPM_VERSION
   */
  readonly pnpmVersion?: string;

  /**
   * Minimum Node.js version of the published packages.
   *
   * @default Toolchain.MIN_NODE_VERSION
   */
  readonly minNodeVersion?: string;

  /**
   * Node.js version of the GitHub workflows, which must satisfy pnpm.
   *
   * @default Toolchain.WORKFLOW_NODE_VERSION
   */
  readonly workflowNodeVersion?: string;

  /**
   * Range of projen the packages are written against, a peer dependency of every package.
   *
   * @default Toolchain.PROJEN_RANGE
   */
  readonly projenRange?: string;

  /**
   * Range of constructs the packages are written against, a peer dependency of every package.
   *
   * @default Toolchain.CONSTRUCTS_RANGE
   */
  readonly constructsRange?: string;
}

/**
 * The versions of the tools of a monorepo: those of its options, or the defaults of this package.
 */
export class Toolchain {
  /**
   * Default TypeScript version.
   */
  public static readonly TYPESCRIPT_VERSION = '~5.9.0';

  /**
   * Default pnpm version.
   */
  public static readonly PNPM_VERSION = '11.9.0';

  /**
   * Default minimum Node.js version of the published packages.
   */
  public static readonly MIN_NODE_VERSION = '22.12.0';

  /**
   * Default Node.js version of the GitHub workflows.
   */
  public static readonly WORKFLOW_NODE_VERSION = '22';

  /**
   * Default range of projen.
   */
  public static readonly PROJEN_RANGE = '^0.105.40';

  /**
   * Default range of constructs.
   */
  public static readonly CONSTRUCTS_RANGE = '^10.5.0';

  /**
   * TypeScript version of every project.
   */
  public readonly typescriptVersion: string;

  /**
   * pnpm version of every project and workflow.
   */
  public readonly pnpmVersion: string;

  /**
   * Minimum Node.js version of the published packages.
   */
  public readonly minNodeVersion: string;

  /**
   * Node.js version of the GitHub workflows.
   */
  public readonly workflowNodeVersion: string;

  /**
   * Range of projen of every package.
   */
  public readonly projenRange: string;

  /**
   * Range of constructs of every package.
   */
  public readonly constructsRange: string;

  /**
   * @param options the versions that differ from the defaults
   */
  public constructor(options: ToolchainOptions = {}) {
    this.typescriptVersion =
      options.typescriptVersion ?? Toolchain.TYPESCRIPT_VERSION;
    this.pnpmVersion = options.pnpmVersion ?? Toolchain.PNPM_VERSION;
    this.minNodeVersion = options.minNodeVersion ?? Toolchain.MIN_NODE_VERSION;
    this.workflowNodeVersion =
      options.workflowNodeVersion ?? Toolchain.WORKFLOW_NODE_VERSION;
    this.projenRange = options.projenRange ?? Toolchain.PROJEN_RANGE;
    this.constructsRange =
      options.constructsRange ?? Toolchain.CONSTRUCTS_RANGE;
  }
}
