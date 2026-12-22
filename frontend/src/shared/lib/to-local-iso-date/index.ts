/** Дата в часовом поясе пользователя как 'YYYY-MM-DD' (toISOString дал бы дату по UTC). */
export function toLocalIsoDate(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
