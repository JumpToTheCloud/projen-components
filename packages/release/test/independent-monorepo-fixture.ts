import { Testing, typescript } from 'projen';
import { GithubCredentials } from 'projen/lib/github';
import { parse } from 'yaml';
import {
  IndependentPackageOptions,
  IndependentRelease,
  IndependentReleaseOptions,
} from '../src';

/**
 * A monorepo with a private root and two published packages, `docs` depending on `core`, released
 * with {@link IndependentRelease}.
 */
export class IndependentMonorepoFixture {
  /**
   * Creates the monorepo and its release; `docs` joins the release before `core` on purpose.
   *
   * @param options release options that differ from the fixture's
   * @param packageOptions how both packages are versioned
   */
  public static synth(
    options: Partial<IndependentReleaseOptions> = {},
    packageOptions: IndependentPackageOptions = {}
  ): IndependentMonorepoFixture {
    const root = new typescript.TypeScriptProject({
      name: 'example-monorepo',
      defaultReleaseBranch: 'main',
      jest: false,
      release: false,
    });
    const docs = new typescript.TypeScriptProject({
      parent: root,
      outdir: 'packages/docs',
      name: '@example/docs',
      defaultReleaseBranch: 'main',
      jest: false,
      release: false,
      deps: ['@example/core@workspace:^'],
    });
    const core = new typescript.TypeScriptProject({
      parent: root,
      outdir: 'packages/core',
      name: '@example/core',
      defaultReleaseBranch: 'main',
      jest: false,
      release: false,
    });
    const release = new IndependentRelease(root, {
      credentials: GithubCredentials.fromPersonalAccessToken(),
      pnpmVersion: '11.9.0',
      ...options,
    });
    release.addPackage(docs, packageOptions);
    release.addPackage(core, packageOptions);
    return new IndependentMonorepoFixture(root, docs, core, release);
  }

  private snapshot?: Record<string, any>;

  /**
   * @param root the root project
   * @param docs the package that depends on `core`
   * @param core the package without dependencies
   * @param release the component under test
   */
  private constructor(
    public readonly root: typescript.TypeScriptProject,
    public readonly docs: typescript.TypeScriptProject,
    public readonly core: typescript.TypeScriptProject,
    public readonly release: IndependentRelease
  ) {}

  /**
   * The tasks of the root `.projen/tasks.json`.
   */
  public get tasks(): Record<string, any> {
    return this.file('.projen/tasks.json').tasks;
  }

  /**
   * The parsed release workflow.
   */
  public get workflow(): any {
    return parse(this.file('.github/workflows/release.yml'));
  }

  /**
   * The names of the steps of the release job, in order.
   */
  public get stepNames(): string[] {
    return this.workflow.jobs.release.steps.map(
      (step: { name?: string }) => step.name
    );
  }

  /**
   * Returns the step of the release job with the given name.
   *
   * @param name the name of the step
   */
  public step(name: string): any {
    return this.workflow.jobs.release.steps.find(
      (step: { name?: string }) => step.name === name
    );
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
