import { Task } from 'projen';
import { Job } from 'projen/lib/github/workflows-model';

/**
 * The extension points of a release, which other components use without depending on how the
 * release is made.
 */
export interface IReleaseLifecycle {
  /**
   * Expression of the tag the release created, for the steps of a follow-up job.
   */
  readonly tagExpression: string;

  /**
   * Runs a task after the npm packages are published and before the release is committed and
   * tagged, so the files it writes are part of the release commit. It never runs on a dry run or
   * when nothing was released.
   *
   * @param task the task to run
   */
  addPostPublishTask(task: Task): void;

  /**
   * Adds a job to the release workflow that runs once the release was published, never on a dry
   * run or when nothing was released.
   *
   * @param id the id of the job
   * @param job the job
   */
  addFollowUpJob(id: string, job: Job): void;
}
