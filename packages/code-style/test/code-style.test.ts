import { typescript } from 'projen';
import { TrailingComma } from 'projen/lib/javascript';
import { describe, expect, it } from 'vitest';
import { CodeStyleFixture } from './code-style-fixture';
import { CodeStyle } from '../src';

describe('CodeStyle', () => {
  it('formats with single quotes, ES5 trailing commas, bracket spacing and semicolons', () => {
    const fixture = CodeStyleFixture.synth();
    expect(fixture.prettierrc).toEqual({
      trailingComma: 'es5',
      singleQuote: true,
      bracketSpacing: true,
      semi: true,
      overrides: [],
    });
  });

  it('replaces the settings the project was created with', () => {
    const fixture = CodeStyleFixture.synth(
      {},
      {
        prettierOptions: {
          settings: { singleQuote: false, trailingComma: TrailingComma.ALL },
        },
      }
    );
    expect(fixture.prettierrc.singleQuote).toBe(true);
    expect(fixture.prettierrc.trailingComma).toBe('es5');
  });

  it('extends or replaces the shared settings on request', () => {
    const fixture = CodeStyleFixture.synth({
      prettierSettings: { printWidth: 100, semi: false },
    });
    expect(fixture.prettierrc.printWidth).toBe(100);
    expect(fixture.prettierrc.semi).toBe(false);
    expect(fixture.prettierrc.singleQuote).toBe(true);
    expect(fixture.codeStyle.prettierSettings.printWidth).toBe(100);
  });

  it('formats through ESLint with the Prettier plugin', () => {
    const fixture = CodeStyleFixture.synth();
    expect(fixture.file('.eslintrc.json').extends).toContain(
      'plugin:prettier/recommended'
    );
  });

  it('orders public static members, private static ones, fields, the constructor and methods', () => {
    const fixture = CodeStyleFixture.synth();
    expect(fixture.eslintRules['@typescript-eslint/member-ordering']).toEqual([
      'error',
      {
        default: [
          'public-static-field',
          'public-static-method',
          'protected-static-field',
          'protected-static-method',
          'private-static-field',
          'private-static-method',
          'field',
          'constructor',
          'method',
        ],
      },
    ]);
  });

  it('applies only Prettier to a project without ESLint', () => {
    const fixture = CodeStyleFixture.synth({}, { eslint: false });
    expect(fixture.file('.eslintrc.json')).toBeUndefined();
    expect(fixture.prettierrc.singleQuote).toBe(true);
  });

  it('refuses a project without Prettier', () => {
    const project = new typescript.TypeScriptProject({
      name: 'example',
      defaultReleaseBranch: 'main',
    });
    expect(() => new CodeStyle(project)).toThrow(/prettier: true/);
  });

  it('finds the component of a project', () => {
    const fixture = CodeStyleFixture.synth();
    expect(CodeStyle.of(fixture.project)).toBe(fixture.codeStyle);
  });
});
