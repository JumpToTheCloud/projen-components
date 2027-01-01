import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Testing } from 'projen';
import { parse } from 'yaml';
import { JttcMonorepo, JttcPackage, JttcPackageOptions } from '../../projenrc';

/**
 * A copy of this repository in a temporary directory, with the packages and bundles a test needs.
 */
export class RepositoryFixture {
  /**
   * Creates an empty repository in the system temporary directory.
   */
  public static create(): RepositoryFixture {
    return new RepositoryFixture(
      mkdtempSync(join(tmpdir(), 'projen-components-'))
    );
  }

  /**
   * The root of the repository.
   */
  public readonly root: JttcMonorepo;

  private snapshot?: Record<string, any>;

  /**
   * @param directory the directory of the repository
   */
  private constructor(public readonly directory: string) {
    this.root = new JttcMonorepo({
      repository: 'https://github.com/example/components',
      description: 'Components of the example.',
      outdir: directory,
    });
  }

  /**
   * Writes the root `index.md` of the bundle of a package before the package is declared.
   *
   * @param packageDirectory the directory of the package below `packages/`
   * @param frontmatter the frontmatter lines of the index, without the delimiters
   */
  public writeBundle(packageDirectory: string, frontmatter: string[]): this {
    const bundle = join(
      this.directory,
      'packages',
      packageDirectory,
      'knowledge'
    );
    mkdirSync(bundle, { recursive: true });
    writeFileSync(
      join(bundle, 'index.md'),
      ['---', ...frontmatter, '---', '# Knowledge', ''].join('\n')
    );
    return this;
  }

  /**
   * Declares a package of the repository.
   *
   * @param directory the directory of the package below `packages/`
   * @param options options that differ from the fixture's
   */
  public addPackage(
    directory: string,
    options: Partial<JttcPackageOptions> = {}
  ): JttcPackage {
    return new JttcPackage({
      parent: this.root,
      directory,
      description: `The ${directory} components.`,
      majorVersion: 1,
      prerelease: 'rc',
      ...options,
    });
  }

  /**
   * Deletes the temporary directory of the repository.
   */
  public remove(): void {
    rmSync(this.directory, { recursive: true, force: true });
  }

  /**
   * The jobs of the synthesized release workflow.
   */
  public get releaseJobs(): Record<string, any> {
    return parse(this.files['.github/workflows/release.yml']).jobs;
  }

  /**
   * The knowledge workflow, or undefined when the repository has no bundle.
   */
  public get knowledgeWorkflow(): any {
    const file = this.files['.github/workflows/knowledge.yml'];
    return file === undefined ? undefined : parse(file);
  }

  /**
   * The tasks of the root.
   */
  public get tasks(): Record<string, any> {
    return this.files['.projen/tasks.json'].tasks;
  }

  private get files(): Record<string, any> {
    this.snapshot ??= Testing.synth(this.root);
    return this.snapshot;
  }
}
