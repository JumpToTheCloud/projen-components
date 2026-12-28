import { IStarlightPlugin } from './starlight-plugin';

/**
 * Options for the {@link StarlightBlog} plugin.
 */
export interface StarlightBlogOptions {
  /**
   * Title of the blog, whose posts are the pages of `src/content/docs/blog/`.
   */
  readonly title: string;
}

/**
 * The `starlight-blog` plugin, which adds a blog whose posts are pages of the site.
 */
export class StarlightBlog implements IStarlightPlugin {
  /**
   * The npm dependency of the plugin.
   */
  public readonly dependency = 'starlight-blog@^0.31';

  /**
   * Import statements of `astro.config.mjs`.
   */
  public readonly configImports = [
    "import starlightBlog from 'starlight-blog';",
  ];

  /**
   * Import statements of `src/content.config.ts`.
   */
  public readonly contentImports = [
    "import { blogSchema } from 'starlight-blog/schema';",
  ];

  /**
   * The schema of the blog posts, added to the `docs` collection.
   */
  public readonly docsSchemaExtension = 'blogSchema(context)';

  /**
   * @param options the options of the plugin
   */
  public constructor(private readonly options: StarlightBlogOptions) {}

  /**
   * The expression of the plugin.
   */
  public get call(): string {
    return `starlightBlog({ title: ${JSON.stringify(this.options.title)} })`;
  }
}
