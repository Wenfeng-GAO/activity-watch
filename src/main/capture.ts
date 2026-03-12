export type CaptureSkipReason = 'paused' | 'excluded-app';

export type CaptureDecision =
  | {
      skip: true;
      reason: CaptureSkipReason;
    }
  | {
      skip: false;
    };

export type ShouldSkipCaptureInput = {
  now: Date;
  pauseUntil: Date | null;
  frontmostApp: string | null;
  excludedApps: string[];
};

export function shouldSkipCapture(
  input: ShouldSkipCaptureInput,
): CaptureDecision {
  if (input.pauseUntil !== null && input.now < input.pauseUntil) {
    return { skip: true, reason: 'paused' };
  }

  if (
    input.frontmostApp !== null &&
    input.excludedApps.includes(input.frontmostApp)
  ) {
    return { skip: true, reason: 'excluded-app' };
  }

  return { skip: false };
}
