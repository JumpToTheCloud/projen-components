import { describe, expect, it } from 'vitest';
import { NpmAvailabilityWait } from '../src';

describe('NpmAvailabilityWait', () => {
  it('retries a command until it succeeds and fails after the last attempt', () => {
    const loop = new NpmAvailabilityWait('not yet').retry('npm view x');
    expect(loop).toBe(
      'for attempt in $(seq 1 40); do npm view x && exit 0; echo "not yet, retrying in 15s"; sleep 15; done; exit 1'
    );
  });
});
