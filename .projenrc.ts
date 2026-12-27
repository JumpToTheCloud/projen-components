import { javascript, ReleasableCommits, typescript } from 'projen';
import { GithubCredentials, PullRequestLintTrigger } from 'projen/lib/github';
import { AppPermission } from 'projen/lib/github/workflows-model';
import {
  TrailingComma,
  UpgradeDependenciesSchedule,
} from 'projen/lib/javascript';
import { ReleaseTrigger } from 'projen/lib/release';

const project = new typescript.TypeScriptProject({
  name: '@jttc/projen-components',
  description:
    'Generic projen components: testing, code style, release and documentation.',
  keywords: ['projen', 'components', 'vitest', 'release', 'starlight'],
  license: 'Apache-2.0',
  repository: 'https://github.com/JumpToTheCloud/projen-components',
  defaultReleaseBranch: 'main',
  packageManager: javascript.NodePackageManager.PNPM,
  pnpmVersion: '11.9.0',
  typescriptVersion: '~5.9.0',
  minNodeVersion: '22.12.0',
  workflowNodeVersion: '22',
  projenrcTs: true,
  peerDeps: ['projen@^0.105.40', 'constructs@^10.5.0'],
  pnpmOptions: {
    workspaceYamlOptions: {
      allowBuilds: { '@parcel/watcher': false },
    },
  },
  prettier: true,
  prettierOptions: {
    settings: {
      trailingComma: TrailingComma.ES5,
      singleQuote: true,
      bracketSpacing: true,
      semi: true,
    },
  },
  release: true,
  releaseToNpm: true,
  majorVersion: 1,
  prerelease: 'rc',
  npmDistTag: 'next',
  releaseTrigger: ReleaseTrigger.workflowDispatch(),
  releasableCommits: ReleasableCommits.featuresAndFixes(),
  npmAccess: javascript.NpmAccess.PUBLIC,
  npmTrustedPublishing: false,
  depsUpgrade: true,
  depsUpgradeOptions: {
    workflowOptions: {
      schedule: UpgradeDependenciesSchedule.WEEKLY,
    },
  },
  githubOptions: {
    mergify: false,
    projenCredentials: GithubCredentials.fromApp({
      permissions: {
        pullRequests: AppPermission.WRITE,
        contents: AppPermission.WRITE,
      },
    }),
    pullRequestLintOptions: {
      trigger: PullRequestLintTrigger.PULL_REQUEST,
      semanticTitleOptions: {
        types: [
          'feat',
          'fix',
          'chore',
          'docs',
          'style',
          'refactor',
          'test',
          'revert',
          'build',
          'perf',
          'ci',
        ],
      },
    },
  },
});

project.addPackageIgnore('/pnpm-workspace.yaml');

project.synth();
