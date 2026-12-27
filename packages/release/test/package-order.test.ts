import { typescript } from 'projen';
import { describe, expect, it } from 'vitest';
import { PackageOrder } from '../src';

class Workspace {
  public readonly root = new typescript.TypeScriptProject({
    name: 'root',
    defaultReleaseBranch: 'main',
    jest: false,
  });

  public add(name: string, deps: string[] = []): typescript.TypeScriptProject {
    return new typescript.TypeScriptProject({
      parent: this.root,
      outdir: `packages/${name}`,
      name,
      defaultReleaseBranch: 'main',
      jest: false,
      deps: deps.map((dep) => `${dep}@workspace:^`),
    });
  }
}

describe('PackageOrder', () => {
  it('puts every package after the packages it depends on', () => {
    const workspace = new Workspace();
    const docs = workspace.add('docs', ['release', 'style']);
    const release = workspace.add('release');
    const style = workspace.add('style');
    const sorted = new PackageOrder([docs, release, style]).sorted();
    expect(sorted.map((pkg) => pkg.package.packageName)).toEqual([
      'release',
      'style',
      'docs',
    ]);
  });

  it('keeps the given order of independent packages', () => {
    const workspace = new Workspace();
    const first = workspace.add('first');
    const second = workspace.add('second');
    expect(new PackageOrder([second, first]).sorted()).toEqual([second, first]);
  });

  it('refuses packages that depend on each other', () => {
    const workspace = new Workspace();
    const left = workspace.add('left', ['right']);
    const right = workspace.add('right', ['left']);
    expect(() => new PackageOrder([left, right]).sorted()).toThrow(
      /depends on itself/
    );
  });
});
