import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { ReleaseVersion } from '../src';

describe('ReleaseVersion', () => {
  it('reads the version of a committed version file', () => {
    const directory = mkdtempSync(join(tmpdir(), 'release-version-'));
    const file = join(directory, 'version.json');
    writeFileSync(file, JSON.stringify({ version: '1.4.0-rc.2' }));
    const version = ReleaseVersion.fromFile(file);
    expect(version.value).toBe('1.4.0-rc.2');
    expect(version.isInitial).toBe(false);
    expect(`${version}`).toBe('1.4.0-rc.2');
  });

  it('starts at the initial version before the first release', () => {
    const directory = mkdtempSync(join(tmpdir(), 'release-version-'));
    const version = ReleaseVersion.fromFile(join(directory, 'version.json'));
    expect(version.value).toBe(ReleaseVersion.INITIAL);
    expect(version.isInitial).toBe(true);
  });

  it('refuses a version file without a version string', () => {
    const directory = mkdtempSync(join(tmpdir(), 'release-version-'));
    const file = join(directory, 'version.json');
    writeFileSync(file, JSON.stringify({ version: 1 }));
    expect(() => ReleaseVersion.fromFile(file)).toThrow(/"version" string/);
  });

  it('refuses a value that is not a semantic version', () => {
    expect(() => new ReleaseVersion('v1.0')).toThrow(/semantic version/);
  });
});
