function addMinutes(now: Date, minutes: number): Date {
  return new Date(now.getTime() + minutes * 60_000);
}

export function pauseForThirtyMinutes(now: Date): Date {
  return addMinutes(now, 30);
}

export function pauseForOneHour(now: Date): Date {
  return addMinutes(now, 60);
}

export function pauseUntilEndOfDay(now: Date): Date {
  const expiresAt = new Date(now.getTime());

  expiresAt.setHours(23, 59, 59, 999);

  return expiresAt;
}
