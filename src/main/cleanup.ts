const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export function shouldDeleteScreenshot(
  capturedAt: Date,
  now: Date,
  retentionDays: number,
): boolean {
  return now.getTime() - capturedAt.getTime() > retentionDays * MILLISECONDS_PER_DAY;
}
