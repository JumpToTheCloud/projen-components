import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JobPermission, JobStep } from 'projen/lib/github/workflows-model';
import { ComponentPackage } from '../packages/monorepo/src';
import { PackageRelease } from '../packages/release/src';

/**
 * Publishes the OKF bundle of a package to its registry and signs it, after every release of the
 * package, with the same version.
 *
 * The bundle is the `knowledge/` directory of the package; its root `index.md` names its registry
 * repository with `x-okfpm-repository`, and a bundle without it is local only. The job pushes it
 * with `okfpm push --strict --require-reviewed`, so a bundle with a concept no person has reviewed
 * is never published, and signs its digest with keyless cosign, so `cosign verify` can check that
 * the release workflow published it.
 */
export class KnowledgePublishing {
  /**
   * okfpm version that publishes the bundles.
   */
  public static readonly OKFPM_VERSION = '1.0.0';

  /**
   * Action that installs cosign.
   */
  public static readonly COSIGN_ACTION = 'sigstore/cosign-installer@v4.1.4';

  /**
   * cosign version installed by the action.
   */
  public static readonly COSIGN_VERSION = 'v3.1.7';

  /**
   * Action that checks out the released tag.
   */
  public static readonly CHECKOUT_ACTION =
    'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1';

  /**
   * Action that sets up Node.js.
   */
  public static readonly NODE_ACTION = 'actions/setup-node@v7.2.0';

  /**
   * Returns the registry repository of a bundle, from the `x-okfpm-repository` of its root
   * `index.md`.
   *
   * @param bundleDirectory the absolute directory of the bundle
   * @returns the repository, or undefined for a bundle that is local only
   */
  public static repositoryOf(bundleDirectory: string): string | undefined {
    const index = join(bundleDirectory, 'index.md');
    if (!existsSync(index)) {
      return undefined;
    }
    const match = readFileSync(index, 'utf8').match(
      /^x-okfpm-repository:\s*"?([^"\n]+)"?\s*$/m
    );
    return match?.[1].trim();
  }

  /**
   * The registry repository of the bundle.
   */
  public readonly repository: string;

  /**
   * Id of the job that publishes the bundle.
   */
  public readonly jobId: string;

  /**
   * @param pkg the package whose bundle is published
   * @param release the release of the package
   * @param repository the registry repository of the bundle
   * @param nodeVersion the Node.js version of the job
   */
  public constructor(
    pkg: ComponentPackage,
    release: PackageRelease,
    repository: string,
    nodeVersion: string
  ) {
    this.repository = repository;
    this.jobId = `${release.id}-knowledge`;
    const bundle = `${release.directory}/${ComponentPackage.KNOWLEDGE_DIRECTORY}`;
    const version = `VERSION="\${TAG#${release.tagPrefix}v}"`;
    const okfpm = `npx --yes okfpm@${KnowledgePublishing.OKFPM_VERSION}`;
    const registry = {
      TAG: release.tagExpression,
      OKFPM_REGISTRY_HOST: repository.split('/')[0],
      OKFPM_REGISTRY_USERNAME: '${{ github.actor }}',
      OKFPM_REGISTRY_PASSWORD: '${{ secrets.GITHUB_TOKEN }}',
    };
    const steps: JobStep[] = [
      {
        name: 'Checkout',
        uses: KnowledgePublishing.CHECKOUT_ACTION,
        with: { ref: release.tagExpression },
      },
      {
        name: 'Setup Node.js',
        uses: KnowledgePublishing.NODE_ACTION,
        with: { 'node-version': nodeVersion },
      },
      {
        name: 'Install cosign',
        uses: KnowledgePublishing.COSIGN_ACTION,
        with: { 'cosign-release': KnowledgePublishing.COSIGN_VERSION },
      },
      {
        name: `Publish ${bundle}/`,
        env: registry,
        run: [
          version,
          `${okfpm} push ${bundle} --tag "$VERSION" --strict --require-reviewed`,
        ].join('\n'),
      },
      {
        name: `Sign ${bundle}/`,
        env: registry,
        run: [
          version,
          `DIGEST=$(${okfpm} inspect "${repository}:$VERSION" --json | jq -r '.reference | split("@")[1]')`,
          'test -n "$DIGEST"',
          `echo "$OKFPM_REGISTRY_PASSWORD" | cosign login ${registry.OKFPM_REGISTRY_HOST} --username "$OKFPM_REGISTRY_USERNAME" --password-stdin`,
          `cosign sign --yes "${repository}@$DIGEST"`,
        ].join('\n'),
      },
    ];
    release.addFollowUpJob(this.jobId, {
      name: `Publish the knowledge of ${pkg.package.packageName}`,
      runsOn: ['ubuntu-latest'],
      permissions: {
        contents: JobPermission.READ,
        packages: JobPermission.WRITE,
        idToken: JobPermission.WRITE,
      },
      steps,
    });
  }
}
