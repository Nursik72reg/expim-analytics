-- Операции, из которых сложились показатели отчёта за период (детализация).
-- Сумма по строкам равна итогам report.sql — это проверяется тестом.
SELECT 'sale'                    AS kind,
       s.id                      AS sale_id,
       NULL                      AS return_id,
       s.sold_at                 AS date,
       s.product_id              AS product_id,
       p.name                    AS product_name,
       s.marketplace             AS marketplace,
       s.quantity                AS quantity,
       s.quantity * s.unit_price AS revenue,
       COALESCE((SELECT SUM(a.quantity * a.unit_cost) FROM cogs_allocations a
                 WHERE a.sale_id = s.id AND a.return_id IS NULL), 0) AS cogs,
       COALESCE((SELECT SUM(e.amount) FROM sale_expenses e WHERE e.sale_id = s.id), 0) AS expenses,
       s.quantity - COALESCE((SELECT SUM(a.quantity) FROM cogs_allocations a
                              WHERE a.sale_id = s.id AND a.return_id IS NULL), 0) AS shortage_qty
FROM sales s
JOIN products p ON p.id = s.product_id
WHERE s.sold_at BETWEEN :from AND :to
UNION ALL
SELECT 'return',
       s.id,
       r.id,
       r.returned_at,
       s.product_id,
       p.name,
       s.marketplace,
       -r.quantity,
       -r.quantity * s.unit_price,
       -COALESCE((SELECT SUM(a.quantity * a.unit_cost) FROM cogs_allocations a
                  WHERE a.return_id = r.id), 0),
       0,
       0
FROM returns r
JOIN sales s ON s.id = r.sale_id
JOIN products p ON p.id = s.product_id
WHERE r.returned_at BETWEEN :from AND :to
ORDER BY date, kind DESC, sale_id;
