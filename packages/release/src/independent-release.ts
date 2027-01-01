import { Component, ReleasableCommits, Task } from 'projen';
import { GithubCredentials, GithubWorkflow } from 'projen/lib/github';
import { Job, JobPermission, JobStep } from 'projen/lib/github/workflows-model';
import { NodeProject } from 'projen/lib/javascript';
import { PackageOrder } from './package-order';
import { PackageRelease } from './package-release';
import { ReleaseJobSetup } from './release-job-setup';

/**
 * Options for the {@link IndependentRelease} component: what every package of the workspace shares.
 */
export interface IndependentReleaseOptions {
  /**
   * Credentials used to push the release commit and tags and to create the GitHub releases.
   */
  readonly credentials: GithubCredentials;

  /**
   * pnpm version used by the release workflow.
   */
  readonly pnpmVersion: string;

  /**
   * Node.js version used by the release workflow.
   *
   * @default "22"
   */
  readonly nodeVersion?: string;

  /**
   * Branch the release commit is pushed to.
   *
   * @default "main"
   */
  readonly branch?: string;

  /**
   * Name of a repository secret with an npm token, for the first publication of a package,
   * before npm trusts the workflow.
   *
   * @default - trusted publishing only
   */
  readonly npmTokenSecret?: string;
}

/**
 * How one package of an {@link IndependentRelease} is versioned.
 */
export interface IndependentPackageOptions {
  /**
   * Conventional Commits types that release the package when a commit of that type touches its
   * directory.
   *
   * @default ["feat", "fix"]
   */
  readonly releasableTypes?: string[];

  /**
   * The only major version released: the first release of the package is `<major>.0.0` and a bump
   * to another major version fails.
   *
   * @default - any major version, starting at 0.0.0
   */
  readonly majorVersion?: number;

  /**
   * Pre-release identifier of every version of the package, such as `rc`: its first release is
   * `<major>.0.0-rc.0`.
   *
   * @default - stable releases
   */
  readonly prerelease?: string;
}

/**
 * Releases every npm package of a workspace with its own version, tag and changelog.
 *
 * The component holds what the packages share; each package joins it with
 * {@link IndependentRelease.addPackage} and its own versioning, so one package can be stable while
 * another is a release candidate.
 *
 * One manually triggered job bumps each package from the commits that touch its directory,
 * builds the workspace, and for each package with a new version, in dependency order, publishes
 * it with provenance and runs its post-publish tasks. Then it commits what those tasks wrote,
 * pushes the commit and every new tag atomically and creates one GitHub release per package.
 * Versions are never committed: each package reads its version from its latest tag, so a package
 * that is not released still gives its dependents its released version. The job sets `RELEASE`,
 * so synthesis keeps the bumped versions of the manifests.
 */
export class IndependentRelease extends Component {
  /**
   * Name of the generated workflow.
   */
  public static readonly WORKFLOW_NAME = 'release';

  /**
   * Id of the job that releases.
   */
  public static readonly JOB_ID = 'release';

  /**
   * Task that bumps every package.
   */
  public readonly bumpTask: Task;

  /**
   * Task that restores the version of every package to what is committed.
   */
  public readonly unbumpTask: Task;

  /**
   * The generated release workflow.
   */
  public readonly workflow?: GithubWorkflow;

  private readonly root: NodeProject;
  private readonly options: IndependentReleaseOptions;
  private readonly branch: string;
  private readonly packageReleases: PackageRelease[] = [];

  /**
   * @param root the root project of the workspace
   * @param options what every package of the release shares
   */
  public constructor(root: NodeProject, options: IndependentReleaseOptions) {
    super(root);
    this.root = root;
    this.options = options;
    this.branch = options.branch ?? 'main';
    this.bumpTask = root.addTask('release:bump', {
      description: 'Bump every package from the commits that touch it',
    });
    this.unbumpTask = root.addTask('release:unbump', {
      description: 'Restore the committed version of every package',
    });
    if (root.github) {
      this.workflow = new GithubWorkflow(
        root.github,
        IndependentRelease.WORKFLOW_NAME
      );
      this.workflow.on({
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
      this.workflow.addJob(IndependentRelease.JOB_ID, {
        runsOn: ['ubuntu-latest'],
        permissions: {},
        steps: [],
      });
    }
  }

  /**
   * The release of every package, in the order they are published: a package after the packages
   * it depends on.
   */
  public get releases(): PackageRelease[] {
    return new PackageOrder(
      this.packageReleases.map((release) => release.package)
    )
      .sorted()
      .map((pkg) => this.forPackage(pkg));
  }

  /**
   * Releases a package of the workspace with its own version, tag and changelog.
   *
   * @param pkg the package
   * @param options how the package is versioned
   * @returns the release of the package
   */
  public addPackage(
    pkg: NodeProject,
    options: IndependentPackageOptions = {}
  ): PackageRelease {
    if (this.packageReleases.some((release) => release.package === pkg)) {
      throw new Error(
        `${pkg.package.packageName} is already one of the packages of the release.`
      );
    }
    const release = new PackageRelease({
      root: this.root,
      package: pkg,
      jobId: IndependentRelease.JOB_ID,
      addJob: (id, job) => this.workflow?.addJob(id, job),
      releasableCommits: ReleasableCommits.ofType(
        options.releasableTypes ?? ['feat', 'fix'],
        '.'
      ),
      majorVersion: options.majorVersion,
      prerelease: options.prerelease,
    });
    this.packageReleases.push(release);
    return release;
  }

  /**
   * Returns the release of a package.
   *
   * @param pkg one of the packages of the release
   */
  public forPackage(pkg: NodeProject): PackageRelease {
    const release = this.packageReleases.find(
      (candidate) => candidate.package === pkg
    );
    if (!release) {
      throw new Error(
        `${pkg.package.packageName} is not one of the packages of the release.`
      );
    }
    return release;
  }

  /**
   * Writes the bump tasks and the release job once every package has joined, in dependency order.
   */
  public override preSynthesize(): void {
    if (this.packageReleases.length === 0) {
      throw new Error('IndependentRelease has no packages to release.');
    }
    const releases = this.releases;
    for (const release of releases) {
      this.bumpTask.exec('npx projen bump', {
        name: `Bump ${release.package.package.packageName}`,
        cwd: release.directory,
      });
      this.unbumpTask.exec('npx projen unbump', {
        name: `Unbump ${release.package.package.packageName}`,
        cwd: release.directory,
      });
    }
    this.workflow?.updateJob(
      IndependentRelease.JOB_ID,
      this.releaseJob(releases)
    );
  }

  private releaseJob(releases: PackageRelease[]): Job {
    const options = this.options;
    const anyRelease = "steps.check.outputs.any == 'true'";
    const publishing = `\${{ ${anyRelease} && !inputs.dry_run }}`;
    const npmEnvironment: Partial<JobStep> = options.npmTokenSecret
      ? {
          env: {
            NODE_AUTH_TOKEN: `\${{ secrets.${options.npmTokenSecret} }}`,
          },
        }
      : {};
    const steps: JobStep[] = [
      ...new ReleaseJobSetup(
        options.credentials,
        options.nodeVersion ?? '22',
        options.pnpmVersion
      ).steps(),
      {
        name: 'Bump versions',
        run: `pnpm exec projen ${this.bumpTask.name}`,
      },
      {
        id: 'check',
        name: 'Check for new versions',
        run: this.checkScript(releases),
      },
      {
        name: 'Build',
        if: `\${{ ${anyRelease} }}`,
        run: 'pnpm exec projen build',
      },
    ];
    for (const release of releases) {
      const released = `steps.check.outputs.${release.publishedOutput} == 'true' && !inputs.dry_run`;
      const name = release.package.package.packageName;
      steps.push(
        {
          name: `Publish ${name}`,
          if: `\${{ ${released} }}`,
          ...npmEnvironment,
          run: `pnpm exec projen ${release.publishTask.name}`,
        },
        {
          name: `Run post-publish tasks of ${name}`,
          if: `\${{ ${released} }}`,
          run: `pnpm exec projen ${release.postPublishTask.name}`,
        }
      );
    }
    steps.push(
      {
        name: 'Commit, tag and push',
        if: publishing,
        env: { TAGS: '${{ steps.check.outputs.tags }}' },
        run: [
          `pnpm exec projen ${this.unbumpTask.name}`,
          'git add --all',
          'git diff --cached --quiet || git commit --message "chore(release): $TAGS"',
          'for TAG in $TAGS; do git tag --annotate "$TAG" --message "$TAG"; done',
          `git push --atomic origin HEAD:${this.branch} $(for TAG in $TAGS; do echo "refs/tags/$TAG"; done)`,
        ].join('\n'),
      },
      {
        id: 'publication',
        name: 'Record the publication',
        if: publishing,
        run: releases
          .map(
            (release) =>
              `echo "${release.publishedOutput}=\${{ steps.check.outputs.${release.publishedOutput} }}" >> $GITHUB_OUTPUT`
          )
          .join('\n'),
      }
    );
    for (const release of releases) {
      steps.push({
        name: `Create GitHub release of ${release.package.package.packageName}`,
        if: `\${{ steps.check.outputs.${release.publishedOutput} == 'true' && !inputs.dry_run }}`,
        env: {
          TAG: `\${{ steps.check.outputs.${release.tagOutput} }}`,
          GH_TOKEN: options.credentials.tokenRef,
        },
        run: [
          `VERSION="\${TAG#${release.tagPrefix}v}"`,
          'case "$VERSION" in *-*) PRERELEASE=--prerelease ;; *) PRERELEASE= ;; esac',
          `gh release create "$TAG" --title "$TAG" --notes-file ${release.changelogFilePath} --verify-tag $PRERELEASE`,
        ].join('\n'),
      });
    }
    const outputs: Record<string, { stepId: string; outputName: string }> = {};
    for (const release of releases) {
      outputs[release.tagOutput] = {
        stepId: 'check',
        outputName: release.tagOutput,
      };
      outputs[release.publishedOutput] = {
        stepId: 'publication',
        outputName: release.publishedOutput,
      };
    }
    return {
      runsOn: ['ubuntu-latest'],
      outputs,
      permissions: {
        contents: JobPermission.WRITE,
        idToken: JobPermission.WRITE,
      },
      env: { CI: 'true', RELEASE: 'true' },
      steps,
    };
  }

  private checkScript(releases: PackageRelease[]): string {
    const lines = ['TAGS=""'];
    for (const release of releases) {
      lines.push(
        `TAG=$(cat ${release.releaseTagFilePath})`,
        `echo "${release.tagOutput}=$TAG" >> $GITHUB_OUTPUT`,
        `if git ls-remote --exit-code --tags origin "refs/tags/$TAG" > /dev/null; then echo "$TAG already exists"; echo "${release.publishedOutput}=false" >> $GITHUB_OUTPUT; else echo "${release.publishedOutput}=true" >> $GITHUB_OUTPUT; TAGS="$TAGS $TAG"; fi`
      );
    }
    lines.push(
      'TAGS="${TAGS# }"',
      'echo "tags=$TAGS" >> $GITHUB_OUTPUT',
      'if [ -n "$TAGS" ]; then echo "any=true" >> $GITHUB_OUTPUT; else echo "No package has a new version"; echo "any=false" >> $GITHUB_OUTPUT; fi'
    );
    return lines.join('\n');
  }
}
