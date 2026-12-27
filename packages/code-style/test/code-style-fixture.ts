import { Testing, typescript } from 'projen';
import { CodeStyle, CodeStyleOptions } from '../src';

/**
 * A TypeScript project with Prettier and the {@link CodeStyle} component, synthesized on first read.
 */
export class CodeStyleFixture {
  /**
   * Creates a project with Prettier enabled and the CodeStyle component.
   *
   * @param options the options of the component
   * @param projectOptions options of the project that differ from the fixture's
   */
  public static synth(
    options: CodeStyleOptions = {},
    projectOptions: Partial<typescript.TypeScriptProjectOptions> = {}
  ): CodeStyleFixture {
    const project = new typescript.TypeScriptProject({
      name: 'example',
      defaultReleaseBranch: 'main',
      prettier: true,
      ...projectOptions,
    });
    return new CodeStyleFixture(project, new CodeStyle(project, options));
  }

  private snapshot?: Record<string, any>;

  /**
   * @param project the synthesized project
   * @param codeStyle the component under test
   */
  private constructor(
    public readonly project: typescript.TypeScriptProject,
    public readonly codeStyle: CodeStyle
  ) {}

  /**
   * The generated `.prettierrc.json`.
   */
  public get prettierrc(): Record<string, unknown> {
    return this.file('.prettierrc.json');
  }

  /**
   * The rules of the generated `.eslintrc.json`.
   */
  public get eslintRules(): Record<string, unknown> {
    return this.file('.eslintrc.json').rules;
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
