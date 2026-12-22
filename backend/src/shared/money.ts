/** Деньги внутри системы — целые копейки; рубли существуют только на границе API. */
export const toKopecks = (rubles: number): number => Math.round(rubles * 100);

/**
 * Пределы одной операции. Произведение количества на цену в копейках остаётся
 * целым числом, которое JavaScript хранит точно (меньше 2^53).
 */
export const MAX_QUANTITY = 1_000_000;
export const MAX_RUBLES = 10_000_000;

export const toRubles = (kopecks: number): number => kopecks / 100;
