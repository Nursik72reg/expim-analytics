import { BadRequestException, PipeTransform } from '@nestjs/common';
import { z, ZodType } from 'zod';
import { MAX_QUANTITY, MAX_RUBLES } from './money';
import { EXPENSE_TYPES, MARKETPLACES } from './types';

/** Проверяет тело или параметры запроса по схеме; ошибка — 400 с перечнем полей. */
export class ZodPipe<T> implements PipeTransform<unknown, T> {
  constructor(private readonly schema: ZodType<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Проверьте заполнение полей',
        details: result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
      });
    }
    return result.data;
  }
}

/** Date.parse принимает 30 февраля и переносит его на март, поэтому дату сверяем обратным преобразованием. */
function isRealDate(value: string): boolean {
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Дата в формате ГГГГ-ММ-ДД')
  .refine(isRealDate, 'Такой даты не существует');

export const idSchema = z.number().int().positive();
export const quantitySchema = z
  .number()
  .int('Количество — целое число')
  .positive('Количество больше нуля')
  .max(MAX_QUANTITY, 'Не больше 1 000 000 шт. в одной операции');
/** Сумма в рублях, не больше двух знаков после запятой. */
export const moneySchema = z
  .number()
  .nonnegative('Сумма не может быть отрицательной')
  .max(MAX_RUBLES, 'Не больше 10 000 000 ₽')
  .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, 'Не больше двух знаков после запятой');
export const marketplaceSchema = z.enum(MARKETPLACES);
export const expenseTypeSchema = z.enum(EXPENSE_TYPES);

export const periodSchema = z.object({
  from: dateSchema.optional(),
  to: dateSchema.optional(),
});
export type PeriodQuery = z.infer<typeof periodSchema>;
