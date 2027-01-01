import { FileBase, IResolver, Project } from 'projen';
import { PROJEN_MARKER } from 'projen/lib/common';

/**
 * What the generated `src/content.config.ts` holds, read when the project is synthesized.
 */
export interface ContentConfigModel {
  /**
   * Import statements, after those of Astro and Starlight.
   */
  readonly imports: string[];

  /**
   * An expression that extends the schema of the `docs` collection, called with `context`.
   *
   * @default - the schema of Starlight
   */
  readonly docsSchemaExtension?: string;

  /**
   * Collections besides `docs`, by name, as `defineCollection(...)` expressions.
   */
  readonly collections: Record<string, string>;
}

/**
 * The generated `src/content.config.ts`, which declares the `docs` collection of Starlight and the
 * collections of its plugins.
 */
export class ContentConfigFile extends FileBase {
  /**
   * Path of the file, relative to the project.
   */
  public static readonly PATH = 'src/content.config.ts';

  /**
   * @param project the project that owns the file
   * @param model returns what the file holds, called when the project is synthesized
   */
  public constructor(
    project: Project,
    private readonly model: () => ContentConfigModel
  ) {
    super(project, ContentConfigFile.PATH, { readonly: true, marker: true });
  }

  /**
   * Renders the content configuration module.
   *
   * @param _resolver unused: the model holds no lazy values
   */
  protected synthesizeContent(_resolver: IResolver): string {
    const model = this.model();
    const schema = model.docsSchemaExtension
      ? `docsSchema({ extend: (context) => ${model.docsSchemaExtension} })`
      : 'docsSchema()';
    const collections = [
      `  docs: defineCollection({ loader: docsLoader(), schema: ${schema} }),`,
      ...Object.entries(model.collections).map(
        ([name, collection]) => `  ${name}: ${collection},`
      ),
    ];
    return [
      `// ${PROJEN_MARKER}`,
      "import { defineCollection } from 'astro:content';",
      "import { docsLoader } from '@astrojs/starlight/loaders';",
      "import { docsSchema } from '@astrojs/starlight/schema';",
      ...model.imports,
      '',
      'export const collections = {',
      ...collections,
      '};',
      '',
    ].join('\n');
  }
}
