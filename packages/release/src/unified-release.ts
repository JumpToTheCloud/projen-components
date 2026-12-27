import { posix } from 'node:path';
import { Component, ReleasableCommits, Task, TaskShell, Version } from 'projen';
import {
  GithubCredentials,
  GithubWorkflow,
  WorkflowSteps,
} from 'projen/lib/github';
import { Job, JobPermission, JobStep } from 'projen/lib/github/workflows-model';
import { NodeProject } from 'projen/lib/javascript';
import { NpmPublishCommand } from './npm-publish-command';
import { IReleaseLifecycle } from './release-lifecycle';
import { ReleaseVersion } from './release-version';

/**
 * Options for the {@link UnifiedRelease} component.
 */
export interface UnifiedReleaseOptions {
  /**
   * npm packages published by every release.
   */
  readonly packages: NodeProject[];

  /**
   * Credentials used to push the release commit and tag and to create the GitHub release.
   */
  readonly credentials: GithubCredentials;

  /**
   * Branch the release commit is pushed to.
   *
   * @default "main"
   */
  readonly branch?: string;

  /**
   * Commits that trigger a new version.
   *
   * @default ReleasableCommits.featuresAndFixes()
   */
  readonly releasableCommits?: ReleasableCommits;

  /**
   * Node.js version used by the release workflow.
   *
   * @default "22"
   */
  readonly nodeVersion?: string;

  /**
   * pnpm version used by the release workflow.
   */
  readonly pnpmVersion: string;

  /**
   * Name of the committed version file.
   *
   * @default ReleaseVersion.FILE_NAME
   */
  readonly versionFile?: string;

  /**
   * The only major version released: the first release starts at `<major>.0.0` and a bump to
   * another major version fails.
   *
   * @default - any major version, starting at 0.0.0
   */
  readonly majorVersion?: number;

  /**
   * Pre-release identifier of every version, such as `rc`: the first release is
   * `<major>.0.0-rc.0` and each release increments the number. Remove it to release the
   * stable version. A pre-release is published to the npm dist-tag
   * {@link NpmPublishCommand.PRERELEASE_DIST_TAG} and as a GitHub pre-release.
   *
   * @default - stable releases
   */
  readonly prerelease?: string;
}

/**
 * Releases every npm package of the repository with a single shared version.
 *
 * One manually triggered job bumps the version, writes it to the committed version file,
 * synthesizes and builds the whole workspace, publishes the npm packages with trusted publishing
 * and provenance, runs the post-publish tasks, commits the result to the release branch, tags it and creates the GitHub release. Every publishing step is idempotent, so a failed
 * run can be run again.
 */
export class UnifiedRelease extends Component implements IReleaseLifecycle {
  /**
   * Name of the generated workflow.
   */
  public static readonly WORKFLOW_NAME = 'release';

  /**
   * Directory where the bump writes the version, tag and changelog.
   */
  public static readonly ARTIFACTS_DIRECTORY = 'dist';

  /**
   * Id of the job that releases.
   */
  public static readonly JOB_ID = 'release';

  /**
   * Expression of the tag the release created, for the steps of a follow-up job.
   */
  public static readonly TAG_EXPRESSION = `\${{ needs.${UnifiedRelease.JOB_ID}.outputs.tag }}`;

  /**
   * The version component that computes the next version.
   */
  public readonly version: Version;

  /**
   * Task that writes the bumped version to the version file and synthesizes the workspace.
   */
  public readonly syncVersionTask: Task;

  /**
   * Task that publishes every npm package that is not published yet.
   */
  public readonly publishTask: Task;

  /**
   * Task that runs every post-publish task, after publishing and before committing.
   */
  public readonly postPublishTask: Task;

  /**
   * The generated release workflow.
   */
  public readonly workflow?: GithubWorkflow;

  private readonly root: NodeProject;
  private readonly branch: string;
  private readonly versionFile: string;

  /**
   * @param root the root project of the monorepo
   * @param options the release options
   */
  public constructor(root: NodeProject, options: UnifiedReleaseOptions) {
    super(root);
    this.root = root;
    this.branch = options.branch ?? 'main';
    this.versionFile = options.versionFile ?? ReleaseVersion.FILE_NAME;

    this.version = new Version(root, {
      versionInputFile: 'package.json',
      artifactsDirectory: UnifiedRelease.ARTIFACTS_DIRECTORY,
      releasableCommits:
        options.releasableCommits ?? ReleasableCommits.featuresAndFixes(),
    });
    const bumpEnvironment = this.version.envForBranch({
      majorVersion: options.majorVersion,
      prerelease: options.prerelease,
    });
    for (const [name, value] of Object.entries(bumpEnvironment)) {
      this.version.bumpTask.env(name, value);
    }

    this.syncVersionTask = this.addSyncVersionTask();
    this.publishTask = this.addPublishTask(options.packages);
    this.postPublishTask = root.addTask('release:post-publish', {
      description:
        'Run every task that needs the published packages, before the release commit',
    });

    if (root.github) {
      this.workflow = this.addWorkflow(
        root,
        options.credentials,
        options.nodeVersion ?? '22',
        options.pnpmVersion
      );
    }
  }

  /**
   * Expression of the tag the release created, {@link UnifiedRelease.TAG_EXPRESSION}.
   */
  public get tagExpression(): string {
    return UnifiedRelease.TAG_EXPRESSION;
  }

  /**
   * Runs a task after the npm packages are published and before the release commit.
   *
   * @param task the task to run
   */
  public addPostPublishTask(task: Task): void {
    this.postPublishTask.spawn(task);
  }

  /**
   * Adds a job to the release workflow that runs once a release was published, never on a dry run
   * or when there was nothing to release. Its steps read the new tag from
   * {@link UnifiedRelease.TAG_EXPRESSION}.
   *
   * @param id the id of the job
   * @param job the job
   */
  public addFollowUpJob(id: string, job: Job): void {
    this.workflow?.addJob(id, {
      ...job,
      needs: [UnifiedRelease.JOB_ID, ...(job.needs ?? [])],
      if: `needs.${UnifiedRelease.JOB_ID}.outputs.published == 'true'`,
    });
  }

  private get versionFilePath(): string {
    return posix.join(
      UnifiedRelease.ARTIFACTS_DIRECTORY,
      this.version.versionFileName
    );
  }

  private get releaseTagFilePath(): string {
    return posix.join(
      UnifiedRelease.ARTIFACTS_DIRECTORY,
      this.version.releaseTagFileName
    );
  }

  private get changelogFilePath(): string {
    return posix.join(
      UnifiedRelease.ARTIFACTS_DIRECTORY,
      this.version.changelogFileName
    );
  }

  private addSyncVersionTask(): Task {
    const task = this.root.addTask('release:sync-version', {
      description: `Write the bumped version to ${this.versionFile} and synthesize the workspace`,
    });
    task.exec(
      `node -e "const fs = require('node:fs'); const version = fs.readFileSync('${this.versionFilePath}', 'utf8').trim(); fs.writeFileSync('${this.versionFile}', JSON.stringify({ version }, undefined, 2) + '\\n');"`
    );
    task.spawn(this.version.unbumpTask);
    task.spawn(this.root.defaultTask!);
    return task;
  }

  private addPublishTask(packages: NodeProject[]): Task {
    const task = this.root.addTask('release:publish', {
      description:
        'Publish every npm package of the release that is not published yet',
      env: { VERSION: `$(cat ${this.versionFilePath})` },
      shell: TaskShell.bash(),
    });
    for (const pkg of packages) {
      const directory = posix.relative(this.root.outdir, pkg.outdir);
      const name = pkg.package.packageName;
      const tarball = posix.join(
        directory,
        pkg.artifactsJavascriptDirectory,
        NpmPublishCommand.tarballName(name, '$VERSION')
      );
      task.exec(new NpmPublishCommand(name, tarball).render(), {
        name: `Publish ${name}`,
      });
    }
    return task;
  }

  private addWorkflow(
    root: NodeProject,
    credentials: GithubCredentials,
    nodeVersion: string,
    pnpmVersion: string
  ): GithubWorkflow {
    const workflow = new GithubWorkflow(
      root.github!,
      UnifiedRelease.WORKFLOW_NAME
    );
    workflow.on({
      workflowDispatch: {
        inputs: {
          dry_run: {
            description: 'Build without publishing, committing or tagging',
            required: false,
            type: 'boolean',
          },
        },
      },
    });
    const publishing =
      "${{ steps.check.outputs.skip != 'true' && !inputs.dry_run }}";
    const steps: JobStep[] = [
      ...credentials.setupSteps,
      WorkflowSteps.checkout({
        with: { fetchDepth: 0, token: credentials.tokenRef },
      }),
      WorkflowSteps.setupGitIdentity({
        gitIdentity: {
          name: 'github-actions[bot]',
          email: '41898282+github-actions[bot]@users.noreply.github.com',
        },
      }),
      {
        name: 'Setup pnpm',
        uses: 'pnpm/action-setup@v6.1.1',
        with: { version: pnpmVersion },
      },
      {
        name: 'Setup Node.js',
        uses: 'actions/setup-node@v7.2.0',
        with: {
          'node-version': nodeVersion,
          'registry-url': 'https://registry.npmjs.org',
        },
      },
      {
        name: 'Update npm for trusted publishing',
        run: 'npm install --global npm@latest',
      },
      { name: 'Install dependencies', run: 'pnpm install --frozen-lockfile' },
      { name: 'Bump version', run: 'pnpm exec projen bump' },
      {
        id: 'check',
        name: 'Check for a new version',
        run: [
          `if [ ! -s ${this.releaseTagFilePath} ]; then echo "No releasable commits"; echo "skip=true" >> $GITHUB_OUTPUT; exit 0; fi`,
          `TAG=$(cat ${this.releaseTagFilePath})`,
          'echo "tag=$TAG" >> $GITHUB_OUTPUT',
          'if git ls-remote --exit-code --tags origin "refs/tags/$TAG" > /dev/null; then echo "$TAG already exists"; echo "skip=true" >> $GITHUB_OUTPUT; else echo "skip=false" >> $GITHUB_OUTPUT; fi',
        ].join('\n'),
      },
      {
        name: 'Synchronize version',
        if: "${{ steps.check.outputs.skip != 'true' }}",
        run: `pnpm exec projen ${this.syncVersionTask.name}`,
      },
      {
        name: 'Build',
        if: "${{ steps.check.outputs.skip != 'true' }}",
        run: 'pnpm exec projen build',
      },
      {
        name: 'Publish npm packages',
        if: publishing,
        run: `pnpm exec projen ${this.publishTask.name}`,
      },
      {
        name: 'Run post-publish tasks',
        if: publishing,
        run: `pnpm exec projen ${this.postPublishTask.name}`,
      },
      {
        name: 'Commit, tag and push',
        if: publishing,
        env: { TAG: '${{ steps.check.outputs.tag }}' },
        run: [
          'git add --all',
          'git commit --message "chore(release): $TAG"',
          'git tag --annotate "$TAG" --message "$TAG"',
          `git push --atomic origin HEAD:${this.branch} "refs/tags/$TAG"`,
        ].join('\n'),
      },
      {
        id: 'publication',
        name: 'Record the publication',
        if: publishing,
        run: 'echo "published=true" >> $GITHUB_OUTPUT',
      },
      {
        name: 'Create GitHub release',
        if: publishing,
        env: {
          TAG: '${{ steps.check.outputs.tag }}',
          GH_TOKEN: credentials.tokenRef,
        },
        run: [
          'case "$TAG" in *-*) PRERELEASE=--prerelease ;; *) PRERELEASE= ;; esac',
          `gh release create "$TAG" --title "$TAG" --notes-file ${this.changelogFilePath} --verify-tag $PRERELEASE`,
        ].join('\n'),
      },
    ];
    workflow.addJob(UnifiedRelease.JOB_ID, {
      runsOn: ['ubuntu-latest'],
      outputs: {
        tag: { stepId: 'check', outputName: 'tag' },
        published: { stepId: 'publication', outputName: 'published' },
      },
      permissions: {
        contents: JobPermission.WRITE,
        idToken: JobPermission.WRITE,
      },
      env: { CI: 'true' },
      steps,
    });
    return workflow;
  }
}
