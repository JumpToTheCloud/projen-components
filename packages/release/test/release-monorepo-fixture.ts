import { Testing, typescript } from 'projen';
import { GithubCredentials } from 'projen/lib/github';
import { parse } from 'yaml';
import { UnifiedRelease, UnifiedReleaseOptions } from '../src';

/**
 * A monorepo with a private root and one published package, released with {@link UnifiedRelease}.
 */
export class ReleaseMonorepoFixture {
  /**
   * Creates the monorepo and its release.
   *
   * @param options release options that differ from the fixture's
   */
  public static synth(
    options: Partial<UnifiedReleaseOptions> = {}
  ): ReleaseMonorepoFixture {
    const root = new typescript.TypeScriptProject({
      name: 'example-monorepo',
      defaultReleaseBranch: 'main',
      jest: false,
      release: false,
    });
    const library = new typescript.TypeScriptProject({
      parent: root,
      outdir: 'packages/library',
      name: '@example/library',
      defaultReleaseBranch: 'main',
      jest: false,
      release: false,
    });
    const release = new UnifiedRelease(root, {
      packages: [library],
      credentials: GithubCredentials.fromPersonalAccessToken(),
      pnpmVersion: '11.9.0',
      ...options,
    });
    return new ReleaseMonorepoFixture(root, release);
  }

  private snapshot?: Record<string, any>;

  /**
   * @param root the root project
   * @param release the component under test
   */
  private constructor(
    public readonly root: typescript.TypeScriptProject,
    public readonly release: UnifiedRelease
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
