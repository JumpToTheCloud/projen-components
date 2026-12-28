import { IStarlightPlugin } from './starlight-plugin';

/**
 * Where a changelog is linked from the sidebar.
 */
export enum ChangelogSidebarLink {
  /**
   * A link to the list of every version.
   */
  ALL = 'all',

  /**
   * A link to the latest version.
   */
  LATEST = 'latest',

  /**
   * Links to the most recent versions.
   */
  RECENT = 'recent',
}

/**
 * A changelog read from the GitHub releases of a repository.
 */
export interface GithubChangelog {
  /**
   * Base path of the pages of the changelog, such as `changelog`.
   */
  readonly base: string;

  /**
   * Owner of the repository on GitHub.
   */
  readonly owner: string;

  /**
   * Name of the repository on GitHub.
   */
  readonly repo: string;

  /**
   * Title of the changelog.
   *
   * @default "Changelog"
   */
  readonly title?: string;

  /**
   * Keep only the releases whose title starts with this prefix, and remove it from the title, such
   * as `vitest@` for the releases of one package of a monorepo tagged `vitest@v1.0.0`.
   *
   * @default - every release
   */
  readonly tagPrefix?: string;

  /**
   * Versions per page of the list.
   *
   * @default 10
   */
  readonly pageSize?: number;

  /**
   * The link to the changelog added to the sidebar, with its label.
   *
   * @default - no link in the sidebar
   */
  readonly sidebar?: {
    readonly label: string;
    readonly type: ChangelogSidebarLink;
  };
}

/**
 * The `starlight-changelogs` plugin, which generates the pages of one or more changelogs from the
 * GitHub releases of their repositories when the site is built.
 *
 * The releases are read with the token of the `GITHUB_TOKEN` environment variable when it is set,
 * which raises the rate limit of the GitHub API and gives access to private repositories.
 */
export class StarlightChangelogs implements IStarlightPlugin {
  /**
   * Environment variable with the GitHub token used to read the releases.
   */
  public static readonly TOKEN_VARIABLE = 'GITHUB_TOKEN';

  /**
   * The npm dependency of the plugin.
   */
  public readonly dependency = 'starlight-changelogs@^0.7';

  /**
   * The expression of the plugin.
   */
  public readonly call = 'starlightChangelogs()';

  /**
   * Import statements of `src/content.config.ts`.
   */
  public readonly contentImports = [
    "import { changelogsLoader } from 'starlight-changelogs/loader';",
  ];

  /**
   * @param changelogs the changelogs of the site
   */
  public constructor(private readonly changelogs: GithubChangelog[]) {}

  /**
   * Import statements of `astro.config.mjs`.
   */
  public get configImports(): string[] {
    const sidebar = this.changelogs.some((changelog) => changelog.sidebar);
    return [
      sidebar
        ? "import starlightChangelogs, { makeChangelogsSidebarLinks } from 'starlight-changelogs';"
        : "import starlightChangelogs from 'starlight-changelogs';",
    ];
  }

  /**
   * The sidebar links of the changelogs that ask for one.
   */
  public get sidebarItems(): string[] {
    const links = this.changelogs
      .filter((changelog) => changelog.sidebar)
      .map((changelog) =>
        JSON.stringify({
          type: changelog.sidebar!.type,
          base: changelog.base,
          label: changelog.sidebar!.label,
        })
      );
    return links.length > 0
      ? [`...makeChangelogsSidebarLinks([${links.join(', ')}])`]
      : [];
  }

  /**
   * The `changelogs` collection with one GitHub loader entry per changelog.
   */
  public get collections(): Record<string, string> {
    const entries = this.changelogs.map((changelog) => this.entry(changelog));
    return {
      changelogs: `defineCollection({ loader: changelogsLoader([${entries.join(', ')}]) })`,
    };
  }

  private entry(changelog: GithubChangelog): string {
    const fields = [
      "provider: 'github'",
      `base: ${JSON.stringify(changelog.base)}`,
      `owner: ${JSON.stringify(changelog.owner)}`,
      `repo: ${JSON.stringify(changelog.repo)}`,
      `token: process.env.${StarlightChangelogs.TOKEN_VARIABLE}`,
    ];
    if (changelog.title) {
      fields.push(`title: ${JSON.stringify(changelog.title)}`);
    }
    if (changelog.pageSize) {
      fields.push(`pageSize: ${changelog.pageSize}`);
    }
    if (changelog.tagPrefix) {
      const prefix = JSON.stringify(changelog.tagPrefix);
      fields.push(
        `process: ({ title }) => (title.startsWith(${prefix}) ? title.slice(${changelog.tagPrefix.length}) : undefined)`
      );
    }
    return `{ ${fields.join(', ')} }`;
  }
}
