/**
 * A Starlight plugin of a {@link StarlightDocsProject}: what it installs and what it adds to the
 * generated `astro.config.mjs` and `src/content.config.ts`.
 */
export interface IStarlightPlugin {
  /**
   * The npm dependency of the plugin, with its range, such as `starlight-blog@^0.31`.
   */
  readonly dependency: string;

  /**
   * Import statements of `astro.config.mjs`.
   */
  readonly configImports: string[];

  /**
   * The expression of the plugin in the `plugins` of Starlight, such as `starlightBlog()`.
   */
  readonly call: string;

  /**
   * Expressions appended to the sidebar of Starlight, such as a spread of generated links.
   */
  readonly sidebarItems?: string[];

  /**
   * Import statements of `src/content.config.ts`.
   */
  readonly contentImports?: string[];

  /**
   * Content collections the plugin needs, by name, as `defineCollection(...)` expressions.
   */
  readonly collections?: Record<string, string>;

  /**
   * An expression that extends the schema of the `docs` collection, called with `context`, such
   * as `blogSchema(context)`.
   */
  readonly docsSchemaExtension?: string;
}
