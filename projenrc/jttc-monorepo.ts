import { CodeStyle } from '../packages/code-style/src';
import { ComponentsMonorepo } from '../packages/monorepo/src';
import { IndependentRelease } from '../packages/release/src';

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
}

/**
 * The root of this repository: a {@link ComponentsMonorepo} of `@jttc` packages with the shared
 * code style and a release of every package with its own version.
 */
export class JttcMonorepo extends ComponentsMonorepo {
  /**
   * The release of the packages, each with its own version, tag and changelog.
   */
  public readonly independentRelease: IndependentRelease;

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
    });
    new CodeStyle(this);
    this.independentRelease = new IndependentRelease(this, {
      credentials: this.credentials,
      pnpmVersion: this.toolchain.pnpmVersion,
      nodeVersion: this.toolchain.workflowNodeVersion,
    });
  }
}
