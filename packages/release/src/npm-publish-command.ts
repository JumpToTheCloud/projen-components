/**
 * The shell command that publishes one npm tarball of a release, safe to run again.
 *
 * It skips a version npm already has, publishes with provenance and public access, and picks the
 * dist-tag from the version: a pre-release goes to {@link NpmPublishCommand.PRERELEASE_DIST_TAG},
 * so that `npm install` keeps installing the latest stable version, and a stable version goes to
 * `latest`. The command needs a shell with `case`, such as bash.
 */
export class NpmPublishCommand {
  /**
   * npm dist-tag of pre-release versions.
   */
  public static readonly PRERELEASE_DIST_TAG = 'next';

  /**
   * File name that `pnpm pack` gives the tarball of a package, such as `scope-name-<version>.tgz`.
   *
   * @param packageName the npm name of the package
   * @param version the version, or a shell expression of it
   */
  public static tarballName(packageName: string, version: string): string {
    return `${packageName.replace(/^@/, '').replace('/', '-')}-${version}.tgz`;
  }

  /**
   * @param packageName the npm name of the package, such as `@scope/name`
   * @param tarball path of the tarball to publish; it may reference the version variable
   * @param versionVariable name of the shell variable that holds the version
   */
  public constructor(
    private readonly packageName: string,
    private readonly tarball: string,
    private readonly versionVariable: string = 'VERSION'
  ) {}

  /**
   * Renders the command.
   */
  public render(): string {
    const version = `$${this.versionVariable}`;
    return `if npm view "${this.packageName}@${version}" version > /dev/null 2>&1; then echo "${this.packageName}@${version} is already published"; else case "${version}" in *-*) DIST_TAG=${NpmPublishCommand.PRERELEASE_DIST_TAG} ;; *) DIST_TAG=latest ;; esac; npm publish "${this.tarball}" --provenance --access public --tag "$DIST_TAG"; fi`;
  }
}
