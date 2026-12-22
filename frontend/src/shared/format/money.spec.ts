import { expect, it } from 'vitest';
import { pcs, pct, rub } from './money';

const plain = (s: string) => s.replace(/\s/g, ' ');

it('пишет суммы в русской записи с разрядами', () => {
  expect(plain(rub(6900))).toBe('6 900 ₽');
  expect(plain(rub(-70.5))).toBe('-70,5 ₽');
  expect(plain(pcs(4))).toBe('4 шт.');
});

it('пишет проценты с запятой, а неопределённое значение — прочерком', () => {
  expect(pct(23.33)).toBe('23,3 %');
  expect(pct(null)).toBe('—');
});
