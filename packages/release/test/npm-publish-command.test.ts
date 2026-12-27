import { describe, expect, it } from 'vitest';
import { NpmPublishCommand } from '../src';

describe('NpmPublishCommand', () => {
  it('names the tarball as pnpm pack does', () => {
    expect(NpmPublishCommand.tarballName('@scope/name', '1.0.0')).toBe(
      'scope-name-1.0.0.tgz'
    );
    expect(NpmPublishCommand.tarballName('plain', '$VERSION')).toBe(
      'plain-$VERSION.tgz'
    );
  });

  it('reads the version from another shell variable on request', () => {
    const command = new NpmPublishCommand(
      'plain',
      'plain.tgz',
      'PLAIN_VERSION'
    ).render();
    expect(command).toContain('npm view "plain@$PLAIN_VERSION" version');
    expect(command).toContain('case "$PLAIN_VERSION" in');
  });
});
