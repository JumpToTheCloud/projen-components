import { IStarlightPlugin } from './starlight-plugin';

/**
 * Options for the {@link StarlightLinksValidator} plugin, passed as they are to
 * `starlight-links-validator`.
 */
export interface StarlightLinksValidatorOptions {
  /**
   * Fail when a link points to an anchor that does not exist in its page.
   *
   * @default true
   */
  readonly errorOnInvalidHashes?: boolean;

  /**
   * Fail on relative links.
   *
   * @default true
   */
  readonly errorOnRelativeLinks?: boolean;

  /**
   * Glob patterns of links that are not validated.
   *
   * @default []
   */
  readonly exclude?: string[];

  /**
   * Fail the build when a link is broken; otherwise only report it.
   *
   * @default true
   */
  readonly failOnError?: boolean;
}

/**
 * The `starlight-links-validator` plugin, which fails the build of the site when an internal link
 * or anchor of a page does not resolve.
 */
export class StarlightLinksValidator implements IStarlightPlugin {
  /**
   * The npm dependency of the plugin.
   */
  public readonly dependency = 'starlight-links-validator@^0.27';

  /**
   * Import statements of `astro.config.mjs`.
   */
  public readonly configImports = [
    "import starlightLinksValidator from 'starlight-links-validator';",
  ];

  /**
   * @param options the options of the plugin
   */
  public constructor(
    private readonly options: StarlightLinksValidatorOptions = {}
  ) {}

  /**
   * The expression of the plugin.
   */
  public get call(): string {
    const options =
      Object.keys(this.options).length > 0 ? JSON.stringify(this.options) : '';
    return `starlightLinksValidator(${options})`;
  }
}
