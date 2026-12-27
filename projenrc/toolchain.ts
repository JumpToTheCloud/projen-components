import { javascript } from 'projen';

/**
 * Toolchain and formatting settings shared by the root and every package of the repository.
 */
export class Toolchain {
  /**
   * TypeScript version used by every project.
   */
  public static readonly TYPESCRIPT_VERSION = '~5.9.0';

  /**
   * pnpm version used by every project.
   */
  public static readonly PNPM_VERSION = '11.9.0';

  /**
   * Minimum Node.js version supported by the published packages.
   */
  public static readonly MIN_NODE_VERSION = '22.12.0';

  /**
   * Node.js version used by the GitHub workflows, which must satisfy pnpm.
   */
  public static readonly WORKFLOW_NODE_VERSION = '22';

  /**
   * Range of projen the packages are written against, a peer dependency of every package.
   */
  public static readonly PROJEN_RANGE = '^0.105.40';

  /**
   * Range of constructs the packages are written against, a peer dependency of every package.
   */
  public static readonly CONSTRUCTS_RANGE = '^10.5.0';

  /**
   * Prettier options shared by every project.
   */
  public static get prettierOptions(): javascript.PrettierOptions {
    return {
      settings: {
        trailingComma: javascript.TrailingComma.ES5,
        singleQuote: true,
        bracketSpacing: true,
        semi: true,
      },
    };
  }
}
