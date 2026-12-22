import { Injectable } from '@nestjs/common';

/** События, которыми модули сообщают друг другу об изменениях, не зная друг о друге. */
export interface DomainEventMap {
  /** Изменились поступления, продажи или возвраты товара — себестоимость нужно пересчитать. */
  'product.movements-changed': { productId: number };
}

type EventName = keyof DomainEventMap;
type Handler<K extends EventName> = (payload: DomainEventMap[K]) => void;

/**
 * Синхронная шина событий внутри процесса.
 *
 * Обработчик выполняется в той же транзакции SQLite, что и вызвавшая его запись:
 * если пересчёт упал, откатывается и сама операция. Так устроены события, от
 * которых зависит согласованность данных (пересчёт себестоимости).
 *
 * События «наружу» — уведомления, обновление агрегатов, другие сервисы — в проде
 * идут иначе: записываются в таблицу и уходят через очередь уже после сохранения операции.
 */
@Injectable()
export class DomainEvents {
  private readonly handlers = new Map<EventName, Handler<EventName>[]>();

  on<K extends EventName>(event: K, handler: Handler<K>): void {
    // тип обработчика привязан к имени события сигнатурой on/emit; в общем хранилище он расширяется
    const stored = handler as unknown as Handler<EventName>;
    this.handlers.set(event, [...(this.handlers.get(event) ?? []), stored]);
  }

  emit<K extends EventName>(event: K, payload: DomainEventMap[K]): void {
    for (const handler of this.handlers.get(event) ?? []) handler(payload);
  }
}
