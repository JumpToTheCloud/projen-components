import { NodeProject } from 'projen/lib/javascript';

/**
 * Orders the packages of a workspace so that every package comes after the packages it depends
 * on, which is the order they must be published in.
 */
export class PackageOrder {
  /**
   * @param packages the packages to order
   */
  public constructor(private readonly packages: NodeProject[]) {}

  /**
   * Returns the packages in dependency order, keeping the given order between packages that do
   * not depend on each other.
   *
   * @throws when two packages depend on each other
   */
  public sorted(): NodeProject[] {
    const sorted: NodeProject[] = [];
    for (const pkg of this.packages) {
      this.visit(pkg, sorted, new Set());
    }
    return sorted;
  }

  private visit(
    pkg: NodeProject,
    sorted: NodeProject[],
    visiting: Set<NodeProject>
  ): void {
    if (sorted.includes(pkg)) {
      return;
    }
    if (visiting.has(pkg)) {
      throw new Error(
        `${pkg.package.packageName} depends on itself through other packages of the release.`
      );
    }
    visiting.add(pkg);
    for (const dependency of pkg.deps.all) {
      const required = this.packages.find(
        (candidate) => candidate.package.packageName === dependency.name
      );
      if (required && required !== pkg) {
        this.visit(required, sorted, visiting);
      }
    }
    visiting.delete(pkg);
    sorted.push(pkg);
  }
}
