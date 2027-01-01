import { Testing } from 'projen';
import { parse } from 'yaml';
import {
  ComponentPackage,
  ComponentPackageOptions,
  ComponentsMonorepo,
  ComponentsMonorepoOptions,
} from '../src';

/**
 * A monorepo of projen component packages with `core` and `docs`, synthesized in memory.
 */
export class MonorepoFixture {
  /**
   * Creates the monorepo and its two packages.
   *
   * @param options monorepo options that differ from the fixture's
   * @param packageOptions options of both packages that differ from the fixture's
   */
  public static create(
    options: Partial<ComponentsMonorepoOptions> = {},
    packageOptions: Partial<ComponentPackageOptions> = {}
  ): MonorepoFixture {
    const root = new ComponentsMonorepo({
      name: 'example-monorepo',
      description: 'Components of the example.',
      repository: 'https://github.com/example/components',
      scope: '@example',
      ...options,
    });
    const core = new ComponentPackage({
      parent: root,
      directory: 'core',
      description: 'The core components.',
      keywords: ['core'],
      ...packageOptions,
    });
    const docs = new ComponentPackage({
      parent: root,
      directory: 'docs',
      description: 'The documentation components.',
      ...packageOptions,
    });
    return new MonorepoFixture(root, core, docs);
  }

  private snapshot?: Record<string, any>;

  /**
   * @param root the monorepo
   * @param core the first package
   * @param docs the second package
   */
  private constructor(
    public readonly root: ComponentsMonorepo,
    public readonly core: ComponentPackage,
    public readonly docs: ComponentPackage
  ) {}

  /**
   * Returns a synthesized file, parsed when it is JSON or YAML.
   *
   * @param path path of the file, relative to the root
   */
  public file(path: string): any {
    this.snapshot ??= Testing.synth(this.root);
    const content = this.snapshot[path];
    if (typeof content === 'string' && /\.ya?ml$/.test(path)) {
      return parse(content);
    }
    return content;
  }

  /**
   * Whether synthesis wrote a file.
   *
   * @param path path of the file, relative to the root
   */
  public has(path: string): boolean {
    this.file('package.json');
    return path in this.snapshot!;
  }
}
