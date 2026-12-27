import { Component, Project, Task, TaskShell } from 'projen';
import { NpmAvailabilityWait } from './npm-availability-wait';
import { IReleaseLifecycle } from './release-lifecycle';

/**
 * Options for the {@link NpmShrinkwrap} component.
 */
export interface NpmShrinkwrapOptions {
  /**
   * The release after whose publication the dependencies are locked.
   */
  readonly release: IReleaseLifecycle;

  /**
   * Directories to lock, relative to the project, each with a `package.json`.
   *
   * @default []
   */
  readonly directories?: string[];

  /**
   * Name of the task that locks every directory.
   *
   * @default "release:shrinkwrap"
   */
  readonly taskName?: string;
}

/**
 * Locks the npm dependencies of directories that are served from git, after a release.
 *
 * A directory that users install from a git repository instead of from npm, such as a Claude Code
 * plugin or a GitHub Action, often pins a package that the same release publishes. Once npm serves
 * the new version, this component writes the `npm-shrinkwrap.json` of every directory with
 * `npm install --package-lock-only`, so the release commit carries the lock of the version it
 * published. It runs as a post-publish task of the release.
 */
export class NpmShrinkwrap extends Component {
  /**
   * Name of the lock file npm honors in a published or installed package.
   */
  public static readonly LOCK_FILE = 'npm-shrinkwrap.json';

  /**
   * The task that locks every directory.
   */
  public readonly task: Task;

  private readonly wait = new NpmAvailabilityWait();

  /**
   * @param project the project that owns the task, usually the root of the repository
   * @param options the component options
   */
  public constructor(project: Project, options: NpmShrinkwrapOptions) {
    super(project);
    this.task = project.addTask(options.taskName ?? 'release:shrinkwrap', {
      description:
        'Lock the npm dependencies of every directory served from git',
      shell: TaskShell.bash(),
    });
    for (const directory of options.directories ?? []) {
      this.addDirectory(directory);
    }
    options.release.addPostPublishTask(this.task);
  }

  /**
   * Locks the npm dependencies of one more directory.
   *
   * @param directory the directory, relative to the project, with a `package.json`
   */
  public addDirectory(directory: string): void {
    this.task.exec(
      this.wait.retry(
        `npm install --package-lock-only --ignore-scripts --no-audit --no-fund && { [ ! -f package-lock.json ] || mv -f package-lock.json ${NpmShrinkwrap.LOCK_FILE}; }`
      ),
      { name: `Lock ${directory}`, cwd: directory }
    );
  }
}
