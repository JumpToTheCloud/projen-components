import { FileBase, IResolver, Project } from 'projen';
import { PROJEN_MARKER } from 'projen/lib/common';

/**
 * What the generated `astro.config.mjs` holds, read when the project is synthesized.
 */
export interface AstroConfigModel {
  /**
   * Origin the site is served from.
   */
  readonly site: string;

  /**
   * Path the site is served under, without a trailing slash.
   */
  readonly base: string;

  /**
   * Import statements, after those of Astro and Starlight.
   */
  readonly imports: string[];

  /**
   * The options of Starlight as JavaScript properties, each a `name: value` line.
   */
  readonly starlightProperties: string[];
}

/**
 * The generated `astro.config.mjs`, which configures Astro with the Starlight integration.
 */
export class AstroConfigFile extends FileBase {
  /**
   * Path of the file, relative to the project.
   */
  public static readonly PATH = 'astro.config.mjs';

  /**
   * @param project the project that owns the file
   * @param model returns what the file holds, called when the project is synthesized
   */
  public constructor(
    project: Project,
    private readonly model: () => AstroConfigModel
  ) {
    super(project, AstroConfigFile.PATH, { readonly: true, marker: true });
  }

  /**
   * Renders the configuration module.
   *
   * @param _resolver unused: the model holds no lazy values
   */
  protected synthesizeContent(_resolver: IResolver): string {
    const model = this.model();
    return [
      `// ${PROJEN_MARKER}`,
      "import { defineConfig } from 'astro/config';",
      "import starlight from '@astrojs/starlight';",
      ...model.imports,
      '',
      'export default defineConfig({',
      `  site: ${JSON.stringify(model.site)},`,
      `  base: ${JSON.stringify(model.base)},`,
      '  integrations: [',
      '    starlight({',
      ...model.starlightProperties.map((property) => `      ${property},`),
      '    }),',
      '  ],',
      '});',
      '',
    ].join('\n');
  }
}
