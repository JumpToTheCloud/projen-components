import { Testing, typescript } from 'projen';
import { GithubCredentials } from 'projen/lib/github';
import { parse } from 'yaml';
import { StarlightDocsProject, StarlightDocsProjectOptions } from '../src';

/**
 * A repository whose root has a {@link StarlightDocsProject} in `docs/`, synthesized on first
 * read.
 */
export class DocsSiteFixture {
  /**
   * Creates the root and the site.
   *
   * @param options site options that differ from the fixture's
   */
  public static synth(
    options: Partial<StarlightDocsProjectOptions> = {}
  ): DocsSiteFixture {
    const root = new typescript.TypeScriptProject({
      name: 'example-monorepo',
      defaultReleaseBranch: 'main',
      jest: false,
      release: false,
      githubOptions: {
        projenCredentials: GithubCredentials.fromPersonalAccessToken(),
      },
    });
    const docs = new StarlightDocsProject({
      parent: root,
      name: '@example/docs',
      title: 'Example',
      description: 'Example documentation.',
      site: 'https://example.dev',
      repository: 'https://github.com/example/example/',
      sidebar: [
        { label: 'Guides', directory: 'guides' },
        { label: 'Reference', directory: 'reference' },
      ],
      ...options,
    });
    return new DocsSiteFixture(root, docs);
  }

  private snapshot?: Record<string, any>;

  /**
   * @param root the root project
   * @param docs the site under test
   */
  private constructor(
    public readonly root: typescript.TypeScriptProject,
    public readonly docs: StarlightDocsProject
  ) {}

  /**
   * The generated `docs/astro.config.mjs`.
   */
  public get astroConfig(): string {
    return this.file('docs/astro.config.mjs');
  }

  /**
   * The generated `docs/src/content.config.ts`.
   */
  public get contentConfig(): string {
    return this.file('docs/src/content.config.ts');
  }

  /**
   * The tasks of the site.
   */
  public get tasks(): Record<string, any> {
    return this.file('docs/.projen/tasks.json').tasks;
  }

  /**
   * Returns a parsed workflow of the root.
   *
   * @param name the name of the workflow
   */
  public workflow(name: string): any {
    return parse(this.file(`.github/workflows/${name}.yml`));
  }

  /**
   * Returns a synthesized file, parsed when it is JSON.
   *
   * @param path path of the file, relative to the root
   */
  public file(path: string): any {
    this.snapshot ??= Testing.synth(this.root);
    return this.snapshot[path];
  }
}
