-- Остатки по партиям на дату :as_of и их стоимость по цене закупки.
-- Остаток партии = поступило − списано продажами + возвращено.
SELECT pu.id           AS purchase_id,
       p.id            AS product_id,
       p.name          AS product_name,
       pu.purchased_at AS purchased_at,
       pu.quantity     AS quantity,
       pu.unit_cost    AS unit_cost,
       pu.quantity - COALESCE((
         SELECT SUM(CASE WHEN a.return_id IS NULL THEN a.quantity ELSE -a.quantity END)
         FROM cogs_allocations a
         WHERE a.purchase_id = pu.id
           AND a.occurred_at <= :as_of
       ), 0)           AS remaining
FROM purchases pu
JOIN products p ON p.id = pu.product_id
WHERE pu.purchased_at <= :as_of
ORDER BY p.name, pu.purchased_at, pu.id;
