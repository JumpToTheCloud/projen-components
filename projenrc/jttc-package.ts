import { existsSync } from 'node:fs';
import { join, posix, relative, sep } from 'node:path';
import { JttcMonorepo } from './jttc-monorepo';
import { KnowledgePublishing } from './knowledge-publishing';
import { CodeStyle } from '../packages/code-style/src';
import {
  ComponentPackage,
  ComponentPackageOptions,
} from '../packages/monorepo/src';
import { PackageRelease } from '../packages/release/src';
import { Vitest } from '../packages/vitest/src';

/**
 * Options for a {@link JttcPackage}.
 */
export interface JttcPackageOptions extends ComponentPackageOptions {
  /**
   * The root of this repository.
   */
  readonly parent: JttcMonorepo;

  /**
   * Whether the package is released on its own, with its own version, tag and changelog.
   *
   * @default true
   */
  readonly release?: boolean;

  /**
   * The only major version released of the package.
   *
   * @default - any major version, starting at 0.0.0
   */
  readonly majorVersion?: number;

  /**
   * Pre-release identifier of every version of the package, such as `rc`.
   *
   * @default - stable releases
   */
  readonly prerelease?: string;
}

/**
 * A package of this repository: a {@link ComponentPackage} tested with Vitest, with the shared code
 * style and, unless `release` is false, its own place in the release of the repository, which also
 * publishes and signs its OKF bundle when the bundle names its registry repository.
 */
export class JttcPackage extends ComponentPackage {
  /**
   * The release of the package, unless it is not released.
   */
  public readonly packageRelease?: PackageRelease;

  /**
   * The publication of the OKF bundle of the package, when it is released and its bundle names its
   * registry repository.
   */
  public readonly knowledgePublishing?: KnowledgePublishing;

  /**
   * @param options the package options
   */
  public constructor(options: JttcPackageOptions) {
    super({ ...options, release: false, prettier: true });
    new Vitest(this);
    new CodeStyle(this);
    const knowledge = join(this.outdir, ComponentPackage.KNOWLEDGE_DIRECTORY);
    if (existsSync(join(knowledge, 'index.md'))) {
      options.parent.knowledgeReview.addBundle(
        relative(options.parent.outdir, knowledge).split(sep).join(posix.sep)
      );
    }
    if (options.release ?? true) {
      this.packageRelease = options.parent.independentRelease.addPackage(this, {
        majorVersion: options.majorVersion,
        prerelease: options.prerelease,
      });
      const repository = KnowledgePublishing.repositoryOf(
        join(this.outdir, ComponentPackage.KNOWLEDGE_DIRECTORY)
      );
      if (repository) {
        this.knowledgePublishing = new KnowledgePublishing(
          this,
          this.packageRelease,
          repository,
          options.parent.toolchain.workflowNodeVersion
        );
      }
    }
  }
}
