import { FileBase, IResolver, Project } from 'projen';

/**
 * The generated `vitest.config.mts`, a TypeScript module that exports the Vitest configuration.
 */
export class VitestConfigFile extends FileBase {
  /**
   * @param project the project that owns the file
   * @param filePath path of the file, relative to the project
   * @param config the Vitest configuration object
   */
  public constructor(
    project: Project,
    filePath: string,
    private readonly config: Record<string, unknown>
  ) {
    super(project, filePath, { readonly: true, marker: true });
  }

  /**
   * Renders the configuration module.
   *
   * @param resolver resolves lazy values of the configuration
   */
  protected synthesizeContent(resolver: IResolver): string {
    const config = resolver.resolve(this.config) as Record<string, unknown>;
    return [
      `// ${this.marker}`,
      "import { defineConfig } from 'vitest/config';",
      '',
      `export default defineConfig(${JSON.stringify(config, undefined, 2)});`,
      '',
    ].join('\n');
  }
}
