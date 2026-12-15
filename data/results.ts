export type Result = {
  id: string;
  nick: string;
  score: number;
  total: number;
  type: string;
  date: string;
};

export function mergeResults(local: Result[], server: Result[]): Result[] {
  const merged = new Map<string, Result>();

  for (const item of [...server, ...local]) {
    const normalizedNick = item.nick.trim().toLowerCase();
    const normalizedType = item.type.trim().toLowerCase();
    const fallbackKey = [
      normalizedNick,
      item.score,
      item.total,
      normalizedType,
      item.date,
    ].join('|');
    const key = item.id || fallbackKey;
    if (!Array.from(merged.values()).some((value) =>
      value.nick.trim().toLowerCase() === normalizedNick &&
      value.score === item.score &&
      value.total === item.total &&
      value.type.trim().toLowerCase() === normalizedType &&
      value.date === item.date
    )) {
      merged.set(key, item);
    }
  }

  function dateValue(date: string): number {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
    if (!match) return 0;
    const timestamp = new Date(
      Number(match[1]),
      Number(match[2]) - 1,
      Number(match[3]),
    ).getTime();
    return Number.isNaN(timestamp) ? 0 : timestamp;
  }

  return Array.from(merged.values()).sort((a, b) =>
    dateValue(b.date) - dateValue(a.date) ||
    b.id.localeCompare(a.id)
  );
}
