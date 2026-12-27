import { posix } from 'node:path';
import { ReleasableCommits, Task, TaskShell, Version } from 'projen';
import { Job } from 'projen/lib/github/workflows-model';
import { NodeProject } from 'projen/lib/javascript';
import { NpmPublishCommand } from './npm-publish-command';
import { IReleaseLifecycle } from './release-lifecycle';

/**
 * Options for a {@link PackageRelease}.
 */
export interface PackageReleaseOptions {
  /**
   * The root of the workspace, which owns the release tasks.
   */
  readonly root: NodeProject;

  /**
   * The package released.
   */
  readonly package: NodeProject;

  /**
   * Id of the job that releases, whose outputs carry the tag and the publication.
   */
  readonly jobId: string;

  /**
   * Adds a follow-up job to the release workflow.
   */
  readonly addJob: (id: string, job: Job) => void;

  /**
   * Commits that trigger a new version of the package, among those that touch its directory.
   */
  readonly releasableCommits: ReleasableCommits;

  /**
   * The only major version released.
   *
   * @default - any major version
   */
  readonly majorVersion?: number;

  /**
   * Pre-release identifier of every version, such as `rc`.
   *
   * @default - stable releases
   */
  readonly prerelease?: string;
}

/**
 * The release of one package of an {@link IndependentRelease}, with its own version, tag,
 * changelog and extension points.
 *
 * The version is computed only from the commits that touch the directory of the package, and its
 * tags are `<id>@v<version>`, where the id is the name of that directory.
 */
export class PackageRelease implements IReleaseLifecycle {
  /**
   * Directory of the package where the bump writes the version, tag and changelog.
   */
  public static readonly ARTIFACTS_DIRECTORY = 'dist';

  /**
   * Id of the package: the name of its directory, which prefixes its tags and its task names.
   */
  public readonly id: string;

  /**
   * The package released.
   */
  public readonly package: NodeProject;

  /**
   * The version component of the package.
   */
  public readonly version: Version;

  /**
   * Task that publishes the package, if npm does not have its version yet.
   */
  public readonly publishTask: Task;

  /**
   * Task that runs every post-publish task of the package.
   */
  public readonly postPublishTask: Task;

  /**
   * Directory of the package relative to the root.
   */
  public readonly directory: string;

  private readonly jobId: string;
  private readonly addJob: (id: string, job: Job) => void;

  /**
   * @param options the release options of the package
   */
  public constructor(options: PackageReleaseOptions) {
    this.package = options.package;
    this.jobId = options.jobId;
    this.addJob = options.addJob;
    this.directory = posix.relative(
      options.root.outdir,
      options.package.outdir
    );
    this.id = posix.basename(this.directory);

    this.version = new Version(options.package, {
      versionInputFile: 'package.json',
      artifactsDirectory: PackageRelease.ARTIFACTS_DIRECTORY,
      tagPrefix: this.tagPrefix,
      releasableCommits: options.releasableCommits,
      versionrcOptions: { path: '.' },
    });
    const bumpEnvironment = this.version.envForBranch({
      majorVersion: options.majorVersion,
      prerelease: options.prerelease,
      tagPrefix: this.tagPrefix,
    });
    for (const [name, value] of Object.entries(bumpEnvironment)) {
      this.version.bumpTask.env(name, value);
    }

    const name = options.package.package.packageName;
    this.publishTask = options.root.addTask(`release:${this.id}:publish`, {
      description: `Publish ${name} if npm does not have its version yet`,
      env: { VERSION: `$(cat ${this.versionFilePath})` },
      shell: TaskShell.bash(),
    });
    this.publishTask.exec(
      new NpmPublishCommand(
        name,
        posix.join(
          this.directory,
          options.package.artifactsJavascriptDirectory,
          NpmPublishCommand.tarballName(name, '$VERSION')
        )
      ).render(),
      { name: `Publish ${name}` }
    );
    this.postPublishTask = options.root.addTask(
      `release:${this.id}:post-publish`,
      {
        description: `Run every task that needs ${name} published, before the release commit`,
      }
    );
  }

  /**
   * Prefix of the tags of the package, `<id>@`.
   */
  public get tagPrefix(): string {
    return `${this.id}@`;
  }

  /**
   * Path of the file with the bumped version, relative to the root.
   */
  public get versionFilePath(): string {
    return posix.join(
      this.directory,
      PackageRelease.ARTIFACTS_DIRECTORY,
      this.version.versionFileName
    );
  }

  /**
   * Path of the file with the tag of the bumped version, relative to the root.
   */
  public get releaseTagFilePath(): string {
    return posix.join(
      this.directory,
      PackageRelease.ARTIFACTS_DIRECTORY,
      this.version.releaseTagFileName
    );
  }

  /**
   * Path of the changelog of the bumped version, relative to the root.
   */
  public get changelogFilePath(): string {
    return posix.join(
      this.directory,
      PackageRelease.ARTIFACTS_DIRECTORY,
      this.version.changelogFileName
    );
  }

  /**
   * Name of the job output that holds the tag of the package.
   */
  public get tagOutput(): string {
    return `${this.id}-tag`;
  }

  /**
   * Name of the job output that is `true` once the package was published.
   */
  public get publishedOutput(): string {
    return `${this.id}-published`;
  }

  /**
   * Expression of the tag the release of the package created, for the steps of a follow-up job.
   */
  public get tagExpression(): string {
    return `\${{ needs.${this.jobId}.outputs.${this.tagOutput} }}`;
  }

  /**
   * Runs a task after the package is published and before the release commit.
   *
   * @param task the task to run
   */
  public addPostPublishTask(task: Task): void {
    this.postPublishTask.spawn(task);
  }

  /**
   * Adds a job that runs only once the package was published.
   *
   * @param id the id of the job
   * @param job the job
   */
  public addFollowUpJob(id: string, job: Job): void {
    this.addJob(id, {
      ...job,
      needs: [this.jobId, ...(job.needs ?? [])],
      if: `needs.${this.jobId}.outputs.${this.publishedOutput} == 'true'`,
    });
  }
}
