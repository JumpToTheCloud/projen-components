import { KnowledgeReview } from './knowledge-review';
import { CodeStyle } from '../packages/code-style/src';
import { ComponentsMonorepo } from '../packages/monorepo/src';
import { IndependentRelease } from '../packages/release/src';
import { Vitest } from '../packages/vitest/src';

/**
 * Options for the {@link JttcMonorepo}.
 */
export interface JttcMonorepoOptions {
  /**
   * Source repository URL.
   */
  readonly repository: string;

  /**
   * One-sentence description of the repository.
   */
  readonly description: string;

  /**
   * Root directory of the repository, for the tests of this configuration.
   *
   * @default "."
   */
  readonly outdir?: string;
}

/**
 * The root of this repository: a {@link ComponentsMonorepo} of `@jttc` packages with the shared
 * code style, a release of every package with its own version and Vitest for the tests of the
 * configuration in `test/`.
 */
export class JttcMonorepo extends ComponentsMonorepo {
  /**
   * The release of the packages, each with its own version, tag and changelog.
   */
  public readonly independentRelease: IndependentRelease;

  /**
   * Checks on every pull request that every concept of every bundle is reviewed.
   */
  public readonly knowledgeReview: KnowledgeReview;

  /**
   * @param options the project options
   */
  public constructor(options: JttcMonorepoOptions) {
    super({
      name: 'projen-components-monorepo',
      description: options.description,
      repository: options.repository,
      scope: '@jttc',
      prettier: true,
      outdir: options.outdir,
      devDeps: ['yaml@^2'],
    });
    new Vitest(this, { sourceDirectory: this.srcdir });
    new CodeStyle(this);
    this.independentRelease = new IndependentRelease(this, {
      credentials: this.credentials,
      pnpmVersion: this.toolchain.pnpmVersion,
      nodeVersion: this.toolchain.workflowNodeVersion,
    });
    this.knowledgeReview = new KnowledgeReview(
      this,
      this.toolchain.workflowNodeVersion
    );
  }
}
