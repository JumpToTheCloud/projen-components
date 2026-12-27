import { Component } from 'projen';
import {
  Eslint,
  NodeProject,
  Prettier,
  PrettierSettings,
  TrailingComma,
} from 'projen/lib/javascript';

/**
 * Options for the {@link CodeStyle} component.
 */
export interface CodeStyleOptions {
  /**
   * Prettier settings that replace or extend the shared ones.
   *
   * @default - only the shared settings
   */
  readonly prettierSettings?: PrettierSettings;
}

/**
 * Applies the shared code style to a Node project: the Prettier settings and the ESLint order of
 * class members.
 *
 * Prettier formats with single quotes, ES5 trailing commas, spaces inside braces and semicolons.
 * ESLint requires public static members first, then private static ones, then instance fields,
 * the constructor and methods. projen configures Prettier and its ESLint integration while it
 * creates the project, so the project must be created with `prettier: true`.
 */
export class CodeStyle extends Component {
  /**
   * The shared Prettier settings.
   */
  public static readonly PRETTIER_SETTINGS: PrettierSettings = {
    trailingComma: TrailingComma.ES5,
    singleQuote: true,
    bracketSpacing: true,
    semi: true,
  };

  /**
   * The shared order of class members, the `default` of `@typescript-eslint/member-ordering`.
   */
  public static readonly MEMBER_ORDERING = [
    'public-static-field',
    'public-static-method',
    'protected-static-field',
    'protected-static-method',
    'private-static-field',
    'private-static-method',
    'field',
    'constructor',
    'method',
  ];

  /**
   * Returns the CodeStyle component of a project, if it has one.
   *
   * @param project the project to inspect
   */
  public static of(project: NodeProject): CodeStyle | undefined {
    return project.components.find(
      (component): component is CodeStyle => component instanceof CodeStyle
    );
  }

  /**
   * The Prettier settings the project formats with.
   */
  public readonly prettierSettings: PrettierSettings;

  /**
   * @param project the Node project to configure, which must have Prettier enabled
   * @param options the component options
   */
  public constructor(project: NodeProject, options: CodeStyleOptions = {}) {
    super(project);
    const prettier = Prettier.of(project);
    if (!prettier) {
      throw new Error(
        'CodeStyle needs a project with Prettier enabled: set "prettier: true".'
      );
    }
    this.prettierSettings = {
      ...CodeStyle.PRETTIER_SETTINGS,
      ...options.prettierSettings,
    };
    Object.assign(prettier.settings, this.prettierSettings);
    Eslint.of(project)?.addRules({
      '@typescript-eslint/member-ordering': [
        'error',
        { default: CodeStyle.MEMBER_ORDERING },
      ],
    });
  }
}
