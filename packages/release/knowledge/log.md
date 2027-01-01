# Log

## 2027-01-01

* **Verification**: human:antonio-marquez reviewed and confirmed [IndependentRelease](reference/independent-release.md).
* **Verification**: human:antonio-marquez reviewed and confirmed [NpmPublishCommand](reference/npm-publish-command.md).
* **Verification**: human:antonio-marquez reviewed and confirmed [NpmShrinkwrap](reference/npm-shrinkwrap.md).
* **Verification**: human:antonio-marquez reviewed and confirmed [IReleaseLifecycle](reference/release-lifecycle.md).
* **Verification**: human:antonio-marquez reviewed and confirmed [ReleaseVersion](reference/release-version.md).
* **Verification**: human:antonio-marquez reviewed and confirmed [UnifiedRelease](reference/unified-release.md).

## 2026-12-28

* **Update**: [IndependentRelease](reference/independent-release.md) now takes the versioning of each package in `addPackage`, so one package can be stable while another is a release candidate.

## 2026-12-27

* **Creation**: created [IndependentRelease](reference/independent-release.md), the reference of the IndependentRelease component.
* **Update**: [IReleaseLifecycle](reference/release-lifecycle.md) is also implemented by the release of one package.
* **Creation**: created [IReleaseLifecycle](reference/release-lifecycle.md), the reference of the extension points of a release.
* **Creation**: created [NpmShrinkwrap](reference/npm-shrinkwrap.md), the reference of the NpmShrinkwrap component.
* **Update**: [UnifiedRelease](reference/unified-release.md) runs post-publish tasks and implements IReleaseLifecycle.
* **Creation**: created [UnifiedRelease](reference/unified-release.md), the reference of the UnifiedRelease component.
* **Creation**: created [ReleaseVersion](reference/release-version.md), the reference of ReleaseVersion.
* **Creation**: created [NpmPublishCommand](reference/npm-publish-command.md), the reference of NpmPublishCommand.
