import { IStarlightPlugin } from './starlight-plugin';

/**
 * The `starlight-llms-txt` plugin, which publishes `llms.txt`, `llms-full.txt` and
 * `llms-small.txt` with the content of the site as Markdown for AI agents.
 */
export class StarlightLlmsTxt implements IStarlightPlugin {
  /**
   * The npm dependency of the plugin.
   */
  public readonly dependency = 'starlight-llms-txt@^0.12';

  /**
   * Import statements of `astro.config.mjs`.
   */
  public readonly configImports = [
    "import starlightLlmsTxt from 'starlight-llms-txt';",
  ];

  /**
   * The expression of the plugin.
   */
  public readonly call = 'starlightLlmsTxt()';
}
