import { expect, it } from 'vitest';
import { shareOfRevenue } from '.';

it('считает долю суммы в выручке в процентах', () => {
  expect(shareOfRevenue(4000, 6900)).toBeCloseTo(57.97, 2);
});

it('без выручки доля не определена, а не равна нулю', () => {
  expect(shareOfRevenue(100, 0)).toBeNull();
});
