import { Testing, typescript } from 'projen';
import { Vitest, VitestOptions } from '../src';

/**
 * A TypeScript project with the {@link Vitest} component, synthesized on first read.
 */
export class VitestFixture {
  /**
   * Creates a TypeScript project with Jest disabled and the Vitest component.
   *
   * @param options the options of the component
   * @param projectOptions options of the project that differ from projen's defaults
   */
  public static synth(
    options: VitestOptions = {},
    projectOptions: Partial<typescript.TypeScriptProjectOptions> = {}
  ): VitestFixture {
    const project = new typescript.TypeScriptProject({
      name: 'example',
      defaultReleaseBranch: 'main',
      jest: false,
      ...projectOptions,
    });
    return new VitestFixture(project, new Vitest(project, options));
  }

  private snapshot?: Record<string, any>;

  /**
   * @param project the synthesized project
   * @param vitest the component under test
   */
  private constructor(
    public readonly project: typescript.TypeScriptProject,
    public readonly vitest: Vitest
  ) {}

  /**
   * The tasks of `.projen/tasks.json`.
   */
  public get tasks(): Record<string, any> {
    return this.file('.projen/tasks.json').tasks;
  }

  /**
   * The generated `vitest.config.mts`.
   */
  public get config(): string {
    return this.file('vitest.config.mts');
  }

  /**
   * Returns a synthesized file, parsed when it is JSON.
   *
   * @param path path of the file, relative to the project
   */
  public file(path: string): any {
    this.snapshot ??= Testing.synth(this.project);
    return this.snapshot[path];
  }
}
