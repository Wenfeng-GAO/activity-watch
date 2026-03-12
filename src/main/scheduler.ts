export function computeNextCaptureAt(
  now: Date,
  intervalMinutes: number,
): Date {
  return new Date(now.getTime() + intervalMinutes * 60_000);
}
