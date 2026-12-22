/** Форматы приложения: рубли, проценты и штуки в русской записи. */
const number = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });

export const rub = (n: number) => `${number.format(n)} ₽`;
export const pcs = (n: number) => `${number.format(n)} шт.`;
export const pct = (n: number | null, digits = 1) =>
  n === null ? '—' : `${n.toFixed(digits).replace('.', ',')} %`;
