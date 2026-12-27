/**
 * Retries a shell command until npm serves a version it has just published.
 *
 * npm can take several minutes to process a new version, so a command that installs or looks up
 * that version right after publishing fails at first. The loop runs the command up to
 * {@link NpmAvailabilityWait.ATTEMPTS} times, {@link NpmAvailabilityWait.INTERVAL_SECONDS} seconds
 * apart, about ten minutes in all, and fails when it never succeeds. It needs bash.
 */
export class NpmAvailabilityWait {
  /**
   * Seconds between two attempts.
   */
  public static readonly INTERVAL_SECONDS = 15;

  /**
   * Attempts before giving up.
   */
  public static readonly ATTEMPTS = 40;

  /**
   * @param message what the loop prints before each new attempt
   */
  public constructor(
    private readonly message: string = 'npm has not served the new version yet'
  ) {}

  /**
   * Renders the loop around a command that succeeds once npm serves the version.
   *
   * @param command the command to retry
   */
  public retry(command: string): string {
    return `for attempt in $(seq 1 ${NpmAvailabilityWait.ATTEMPTS}); do ${command} && exit 0; echo "${this.message}, retrying in ${NpmAvailabilityWait.INTERVAL_SECONDS}s"; sleep ${NpmAvailabilityWait.INTERVAL_SECONDS}; done; exit 1`;
  }
}
