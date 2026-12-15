export const DAY = 24 * 60 * 60 * 1000;

export function isStale(lastSync: Date | null, now: Date): boolean {
  if (lastSync === null) return true;

  const age = now.getTime() - lastSync.getTime();
  if (age < 0) return true;
  return age >= DAY;
}
