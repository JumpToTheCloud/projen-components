import { posix } from 'node:path';
import { javascript, JsonFile, Task, typescript } from 'projen';
import { AstroConfigFile } from './astro-config-file';
import { ContentConfigFile } from './content-config-file';
import { StarlightLinksValidator } from './starlight-links-validator';
import { IStarlightPlugin } from './starlight-plugin';

/**
 * A group of the sidebar, generated from the pages of one content directory.
 */
export interface StarlightSidebarGroup {
  /**
   * The label of the group.
   */
  readonly label: string;

  /**
   * The directory under `src/content/docs/` whose pages the group lists.
   */
  readonly directory: string;
}

/**
 * A tag added to the `<head>` of every page.
 */
export interface StarlightHeadTag {
  /**
   * Name of the HTML tag, such as `meta` or `script`.
   */
  readonly tag: string;

  /**
   * Attributes of the tag.
   */
  readonly attrs: Record<string, string | boolean>;

  /**
   * Content of the tag.
   *
   * @default - an empty tag
   */
  readonly content?: string;
}

/**
 * Options for the {@link StarlightDocsProject}.
 */
export interface StarlightDocsProjectOptions extends Omit<
  typescript.TypeScriptProjectOptions,
  'defaultReleaseBranch'
> {
  /**
   * The title of the site.
   */
  readonly title: string;

  /**
   * The description of the site, used in its metadata.
   */
  readonly description: string;

  /**
   * The description of the npm package of the site, in its `package.json`.
   *
   * @default - the description of the site
   */
  readonly packageDescription?: string;

  /**
   * The origin the site is served from, such as `https://example.dev`.
   */
  readonly site: string;

  /**
   * The path the site is served under, such as `/docs`; trailing slashes are removed.
   *
   * @default "" - the root of the origin
   */
  readonly basePath?: string;

  /**
   * The URL of the repository, for the GitHub link and the edit links of the pages.
   */
  readonly repository: string;

  /**
   * The branch the edit links of the pages point to.
   *
   * @default "main"
   */
  readonly defaultReleaseBranch?: string;

  /**
   * The groups of the sidebar, in order.
   */
  readonly sidebar: StarlightSidebarGroup[];

  /**
   * Fail the build when an internal link or anchor does not resolve, with the
   * `starlight-links-validator` plugin.
   *
   * @default true
   */
  readonly linksValidator?: boolean;

  /**
   * Token of the Cloudflare Web Analytics site that counts the visits without cookies. It is
   * public: every page carries it.
   *
   * @default - no analytics: the site loads nothing from third parties
   */
  readonly cloudflareWebAnalyticsToken?: string;

  /**
   * Token of the tag that verifies the site in Google Search Console. It is public.
   *
   * @default - no verification tag
   */
  readonly googleSiteVerification?: string;

  /**
   * Image that social networks show for a link to the site, 1200x630 pixels, relative to
   * `public/`.
   *
   * @default - links are shown without an image
   */
  readonly socialImage?: string;
}

/**
 * A private workspace package with a documentation site built with Astro Starlight.
 *
 * projen owns its configuration: `package.json`, `astro.config.mjs`, `src/content.config.ts` and
 * the tasks. The pages are written by hand in `src/content/docs/`. The project has the basics of
 * a site, the sidebar, the edit links, the metadata and a build that fails on broken links, and
 * grows with any Starlight plugin through {@link StarlightDocsProject.addPlugin}, with head tags
 * through {@link StarlightDocsProject.addHeadTag}, and with tasks that prepare the content before
 * the build through {@link StarlightDocsProject.addPrepareTask}. It is a TypeScript project, so the
 * site can keep its own tools in `tools/`, such as the generator of a page, with ESLint and tests:
 * `compile` builds them before the site, and a site without tools only builds the site.
 */
export class StarlightDocsProject extends typescript.TypeScriptProject {
  /**
   * Script of Cloudflare Web Analytics.
   */
  public static readonly CLOUDFLARE_WEB_ANALYTICS_BEACON =
    'https://static.cloudflareinsights.com/beacon.min.js';

  /**
   * Directory of the pages, relative to the project.
   */
  public static readonly CONTENT_DIRECTORY = 'src/content/docs';

  /**
   * Directory of the built site, relative to the project.
   */
  public static readonly OUTPUT_DIRECTORY = 'dist';

  /**
   * Range of Astro.
   */
  public static readonly ASTRO_VERSION = '^7.5';

  /**
   * Range of Starlight.
   */
  public static readonly STARLIGHT_VERSION = '^0.43';

  /**
   * Default directory of the TypeScript tools of the site, such as generators of pages.
   */
  public static readonly TOOLS_DIRECTORY = 'tools';

  /**
   * TypeScript configuration of the site in `src/`, apart from the one of the tools, so editors
   * resolve the virtual modules of Astro, such as `astro:content`, from the types Astro generates.
   */
  public static readonly SITE_TSCONFIG = 'src/tsconfig.json';

  /**
   * Task that compiles the TypeScript tools of the site, only when it has any.
   */
  public readonly toolsCompileTask: Task;

  /**
   * Task that prepares the content before the site is built.
   */
  public readonly prepareTask: Task;

  /**
   * Task that checks or completes the site after Astro builds it.
   */
  public readonly postBuildTask: Task;

  /**
   * Task that builds the site with Astro.
   */
  public readonly siteBuildTask: Task;

  /**
   * Task that serves the site locally while it is edited.
   */
  public readonly devTask: Task;

  /**
   * Task that serves the built site locally.
   */
  public readonly previewTask: Task;

  /**
   * The origin the site is served from.
   */
  public readonly site: string;

  /**
   * The path the site is served under, without trailing slashes.
   */
  public readonly basePath: string;

  /**
   * The Starlight plugins of the site, in order.
   */
  public readonly plugins: IStarlightPlugin[] = [];

  private readonly headTags: StarlightHeadTag[] = [];
  private readonly siteOptions: StarlightDocsProjectOptions;

  /**
   * @param options the project options
   */
  public constructor(options: StarlightDocsProjectOptions) {
    super({
      outdir: 'docs',
      packageManager: javascript.NodePackageManager.PNPM,
      srcdir: StarlightDocsProject.TOOLS_DIRECTORY,
      libdir: 'lib',
      sampleCode: false,
      release: false,
      package: false,
      jest: false,
      tsconfig: {
        compilerOptions: {
          module: 'NodeNext',
          moduleResolution: javascript.TypeScriptModuleResolution.NODE_NEXT,
          target: 'ES2023',
          lib: ['es2023'],
          esModuleInterop: true,
          types: ['node'],
        },
      },
      ...options,
      description: options.packageDescription ?? options.description,
      defaultReleaseBranch: options.defaultReleaseBranch ?? 'main',
      devDeps: [
        `astro@${StarlightDocsProject.ASTRO_VERSION}`,
        `@astrojs/starlight@${StarlightDocsProject.STARLIGHT_VERSION}`,
        ...(options.devDeps ?? []),
      ],
      gitignore: [
        `/${StarlightDocsProject.OUTPUT_DIRECTORY}/`,
        '/.astro/',
        ...(options.gitignore ?? []),
      ],
    });
    this.siteOptions = options;
    this.site = options.site;
    this.basePath = this.withoutTrailingSlashes(options.basePath ?? '');
    this.package.addField('private', true);
    this.package.addField('type', 'module');
    this.prettier?.addIgnorePattern(AstroConfigFile.PATH);
    this.prettier?.addIgnorePattern(ContentConfigFile.PATH);
    new JsonFile(this, StarlightDocsProject.SITE_TSCONFIG, {
      obj: {
        extends: 'astro/tsconfigs/base',
        include: ['../.astro/types.d.ts', '**/*'],
      },
      allowComments: true,
      marker: true,
    });

    this.toolsCompileTask = this.addTask('tools:compile', {
      description: `Compile the TypeScript tools of ${this.srcdir}/, if the site has any`,
      condition: `find ${this.srcdir} -name '*.ts' 2>/dev/null | grep -q .`,
      exec: 'tsc --build',
    });
    this.prepareTask = this.addTask('site:prepare', {
      description:
        'Compile the tools of the site and prepare its content before it is built',
    });
    this.prepareTask.spawn(this.toolsCompileTask);
    this.siteBuildTask = this.addTask('site:build', {
      description: 'Build the documentation site with Astro',
    });
    this.postBuildTask = this.addTask('site:post-build', {
      description: 'Check or complete the site after Astro builds it',
    });
    this.siteBuildTask.spawn(this.prepareTask);
    this.siteBuildTask.exec('astro build');
    this.siteBuildTask.spawn(this.postBuildTask);
    this.compileTask.reset();
    this.compileTask.spawn(this.siteBuildTask);
    this.devTask = this.addTask('dev', {
      description:
        'Serve the documentation site locally and reload it on every change',
    });
    this.devTask.spawn(this.prepareTask);
    this.devTask.exec('astro dev');
    this.previewTask = this.addTask('preview', {
      description: 'Serve the built documentation site locally',
      exec: 'astro preview',
    });

    if (options.linksValidator ?? true) {
      this.addPlugin(new StarlightLinksValidator());
    }
    this.addAnalyticsAndMetadata(options);

    new AstroConfigFile(this, () => ({
      site: this.site,
      base: this.basePath,
      imports: this.plugins.flatMap((plugin) => plugin.configImports),
      starlightProperties: this.starlightProperties(),
    }));
    new ContentConfigFile(this, () => ({
      imports: this.plugins.flatMap((plugin) => plugin.contentImports ?? []),
      docsSchemaExtension: this.docsSchemaExtension(),
      collections: Object.assign(
        {},
        ...this.plugins.map((plugin) => plugin.collections ?? {})
      ),
    }));
  }

  /**
   * Adds a Starlight plugin: installs it and adds it to the generated configuration.
   *
   * @param plugin the plugin
   */
  public addPlugin(plugin: IStarlightPlugin): void {
    this.plugins.push(plugin);
    this.addDevDeps(plugin.dependency);
  }

  /**
   * Adds a tag to the `<head>` of every page.
   *
   * @param tag the tag
   */
  public addHeadTag(tag: StarlightHeadTag): void {
    this.headTags.push(tag);
  }

  /**
   * Runs a task before the site is built or served, such as one that generates pages.
   *
   * @param task the task
   */
  public addPrepareTask(task: Task): void {
    this.prepareTask.spawn(task);
  }

  /**
   * Runs a task after Astro builds the site, such as one that checks the built pages.
   *
   * @param task the task to run
   */
  public addPostBuildTask(task: Task): void {
    this.postBuildTask.spawn(task);
  }

  private addAnalyticsAndMetadata(options: StarlightDocsProjectOptions): void {
    if (options.cloudflareWebAnalyticsToken) {
      this.addHeadTag({
        tag: 'script',
        attrs: {
          type: 'module',
          src: StarlightDocsProject.CLOUDFLARE_WEB_ANALYTICS_BEACON,
          'data-cf-beacon': JSON.stringify({
            token: options.cloudflareWebAnalyticsToken,
          }),
        },
      });
    }
    if (options.googleSiteVerification) {
      this.addHeadTag({
        tag: 'meta',
        attrs: {
          name: 'google-site-verification',
          content: options.googleSiteVerification,
        },
      });
    }
    if (options.socialImage) {
      const image = `${this.withoutTrailingSlashes(this.site)}${this.basePath}/${options.socialImage}`;
      this.addHeadTag({
        tag: 'meta',
        attrs: { property: 'og:image', content: image },
      });
      this.addHeadTag({
        tag: 'meta',
        attrs: { property: 'og:image:width', content: '1200' },
      });
      this.addHeadTag({
        tag: 'meta',
        attrs: { property: 'og:image:height', content: '630' },
      });
      this.addHeadTag({
        tag: 'meta',
        attrs: { property: 'og:image:alt', content: options.description },
      });
      this.addHeadTag({
        tag: 'meta',
        attrs: { name: 'twitter:image', content: image },
      });
    }
  }

  private starlightProperties(): string[] {
    const repository = this.withoutTrailingSlashes(this.siteOptions.repository);
    const directory = posix.relative(this.root.outdir, this.outdir);
    const editBase = `${repository}/edit/${this.siteOptions.defaultReleaseBranch ?? 'main'}/${directory ? `${directory}/` : ''}`;
    const groups = this.siteOptions.sidebar.map((group) =>
      JSON.stringify({
        label: group.label,
        items: [{ autogenerate: { directory: group.directory } }],
      })
    );
    const sidebar = [
      ...groups,
      ...this.plugins.flatMap((plugin) => plugin.sidebarItems ?? []),
    ];
    const properties = [
      `title: ${JSON.stringify(this.siteOptions.title)}`,
      `description: ${JSON.stringify(this.siteOptions.description)}`,
      `social: [{ icon: 'github', label: 'GitHub', href: ${JSON.stringify(repository)} }]`,
      `editLink: { baseUrl: ${JSON.stringify(editBase)} }`,
      `sidebar: [${sidebar.join(', ')}]`,
    ];
    if (this.headTags.length > 0) {
      properties.push(`head: ${JSON.stringify(this.headTags)}`);
    }
    if (this.plugins.length > 0) {
      properties.push(
        `plugins: [${this.plugins.map((plugin) => plugin.call).join(', ')}]`
      );
    }
    return properties;
  }

  private docsSchemaExtension(): string | undefined {
    const extensions = this.plugins
      .map((plugin) => plugin.docsSchemaExtension)
      .filter((extension): extension is string => extension !== undefined);
    if (extensions.length > 1) {
      throw new Error(
        'Only one Starlight plugin of a site can extend the schema of its pages.'
      );
    }
    return extensions[0];
  }

  /**
   * Removes the slashes at the end of a path or URL in one pass, without a regular expression
   * that a long run of slashes could make slow.
   *
   * @param value the path or URL
   */
  private withoutTrailingSlashes(value: string): string {
    let end = value.length;
    while (end > 0 && value[end - 1] === '/') {
      end -= 1;
    }
    return value.slice(0, end);
  }
}
