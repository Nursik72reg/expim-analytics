-- Управленческий отчёт за период: выручка, себестоимость FIFO, расходы и прибыль
-- в разрезе «товар × площадка». Параметры: :from, :to ('YYYY-MM-DD', включительно).
-- Суммы в копейках. Этот же запрос выполняет приложение (GET /report).
WITH sale_cogs AS (
  SELECT sale_id, SUM(quantity * unit_cost) AS cogs, SUM(quantity) AS allocated_qty
  FROM cogs_allocations
  WHERE return_id IS NULL
  GROUP BY sale_id
),
return_cogs AS (
  SELECT return_id, SUM(quantity * unit_cost) AS cogs
  FROM cogs_allocations
  WHERE return_id IS NOT NULL
  GROUP BY return_id
),
sale_exp AS (
  SELECT sale_id, SUM(amount) AS expenses
  FROM sale_expenses
  GROUP BY sale_id
),
lines AS (
  -- продажи попадают в период по дате продажи
  SELECT s.product_id,
         s.marketplace,
         s.quantity                AS units,
         s.quantity * s.unit_price AS revenue,
         COALESCE(c.cogs, 0)       AS cogs,
         COALESCE(e.expenses, 0)   AS expenses,
         -- недостача: продано больше, чем удалось списать с партий
         s.quantity - COALESCE(c.allocated_qty, 0) AS shortage_qty
  FROM sales s
  LEFT JOIN sale_cogs c ON c.sale_id = s.id
  LEFT JOIN sale_exp  e ON e.sale_id = s.id
  WHERE s.sold_at BETWEEN :from AND :to
  UNION ALL
  -- возвраты сторнируют выручку и себестоимость в периоде даты возврата
  SELECT s.product_id,
         s.marketplace,
         -r.quantity,
         -r.quantity * s.unit_price,
         -COALESCE(rc.cogs, 0),
         0,
         0
  FROM returns r
  JOIN sales s ON s.id = r.sale_id
  LEFT JOIN return_cogs rc ON rc.return_id = r.id
  WHERE r.returned_at BETWEEN :from AND :to
)
SELECT p.id                AS product_id,
       p.name              AS product_name,
       l.marketplace       AS marketplace,
       SUM(l.units)        AS units,
       SUM(l.revenue)      AS revenue,
       SUM(l.cogs)         AS cogs,
       SUM(l.expenses)     AS expenses,
       SUM(l.revenue) - SUM(l.cogs) - SUM(l.expenses) AS profit,
       SUM(l.shortage_qty) AS shortage_qty
FROM lines l
JOIN products p ON p.id = l.product_id
GROUP BY p.id, p.name, l.marketplace
ORDER BY p.name, l.marketplace;
