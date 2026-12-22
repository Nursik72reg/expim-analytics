-- Все денежные суммы хранятся в копейках (INTEGER), даты операций — 'YYYY-MM-DD'.

-- Единый справочник товаров: на него ссылаются все модули.
CREATE TABLE products (
  id         INTEGER PRIMARY KEY,
  name       TEXT    NOT NULL UNIQUE,
  created_at TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Артикулы товара на площадках: у одного товара свой идентификатор на Ozon и на WB.
CREATE TABLE marketplace_skus (
  id           INTEGER PRIMARY KEY,
  product_id   INTEGER NOT NULL REFERENCES products(id),
  marketplace  TEXT    NOT NULL CHECK (marketplace IN ('ozon', 'wb')),
  external_sku TEXT    NOT NULL,
  UNIQUE (marketplace, external_sku)
);

-- Поступления: каждая строка — отдельная партия со своей ценой (основа FIFO).
CREATE TABLE purchases (
  id           INTEGER PRIMARY KEY,
  product_id   INTEGER NOT NULL REFERENCES products(id),
  purchased_at TEXT    NOT NULL,
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  unit_cost    INTEGER NOT NULL CHECK (unit_cost >= 0),
  created_at   TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_purchases_product_date ON purchases (product_id, purchased_at, id);

-- Продажи. (marketplace, external_id) — ключ идемпотентного импорта.
CREATE TABLE sales (
  id           INTEGER PRIMARY KEY,
  product_id   INTEGER NOT NULL REFERENCES products(id),
  marketplace  TEXT    NOT NULL CHECK (marketplace IN ('ozon', 'wb')),
  external_id  TEXT    NOT NULL,
  sold_at      TEXT    NOT NULL,
  quantity     INTEGER NOT NULL CHECK (quantity > 0),
  unit_price   INTEGER NOT NULL CHECK (unit_price >= 0),
  source       TEXT    NOT NULL CHECK (source IN ('manual', 'import')),
  created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (marketplace, external_id)
);
CREATE INDEX idx_sales_product_date ON sales (product_id, sold_at, id);
CREATE INDEX idx_sales_date ON sales (sold_at);

-- Расходы, привязанные к продаже. Новый вид расхода — новое значение type, без изменения схемы.
CREATE TABLE sale_expenses (
  id      INTEGER PRIMARY KEY,
  sale_id INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  type    TEXT    NOT NULL CHECK (type IN ('commission', 'logistics', 'advertising')),
  amount  INTEGER NOT NULL CHECK (amount >= 0),
  UNIQUE (sale_id, type)
);

-- Возвраты: уменьшают выручку и возвращают товар в те же партии.
CREATE TABLE returns (
  id          INTEGER PRIMARY KEY,
  sale_id     INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  external_id TEXT    NOT NULL UNIQUE,
  returned_at TEXT    NOT NULL,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_returns_date ON returns (returned_at);

-- Результат FIFO: какая продажа из какой партии сколько списала и по какой цене.
-- Строка с return_id — обратная запись: возврат вернул столько единиц в партию.
-- occurred_at — дата движения (продажи или возврата): остаток на дату считается
-- без обращения к таблицам продаж.
-- Недостача продажи не хранится: это «продано − списано».
-- Таблица производная: полностью перестраивается из purchases, sales и returns.
CREATE TABLE cogs_allocations (
  id          INTEGER PRIMARY KEY,
  sale_id     INTEGER NOT NULL REFERENCES sales(id) ON DELETE CASCADE,
  purchase_id INTEGER NOT NULL REFERENCES purchases(id),
  return_id   INTEGER REFERENCES returns(id) ON DELETE CASCADE,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  unit_cost   INTEGER NOT NULL,
  occurred_at TEXT    NOT NULL
);
CREATE INDEX idx_alloc_sale ON cogs_allocations (sale_id);
CREATE INDEX idx_alloc_purchase ON cogs_allocations (purchase_id);

-- Журнал запусков импорта: контроль полноты и истории загрузок.
CREATE TABLE import_runs (
  id             INTEGER PRIMARY KEY,
  marketplace    TEXT    NOT NULL,
  started_at     TEXT    NOT NULL DEFAULT (datetime('now')),
  finished_at    TEXT,
  status         TEXT    NOT NULL DEFAULT 'running'
                 CHECK (status IN ('running', 'success', 'partial', 'incomplete')),
  expected_total INTEGER,
  received       INTEGER NOT NULL DEFAULT 0,
  created        INTEGER NOT NULL DEFAULT 0,
  updated        INTEGER NOT NULL DEFAULT 0,
  unchanged      INTEGER NOT NULL DEFAULT 0,
  errors         TEXT    NOT NULL DEFAULT '[]'
);

-- Сырые ответы площадок «как пришли»: одна строка на каждую версию операции.
CREATE TABLE raw_events (
  id            INTEGER PRIMARY KEY,
  marketplace   TEXT    NOT NULL,
  external_id   TEXT    NOT NULL,
  payload       TEXT    NOT NULL,
  payload_hash  TEXT    NOT NULL,
  import_run_id INTEGER NOT NULL REFERENCES import_runs(id),
  received_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  UNIQUE (marketplace, external_id, payload_hash)
);
