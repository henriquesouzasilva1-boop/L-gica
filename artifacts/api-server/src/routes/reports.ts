import { Router, type IRouter } from "express";
import { db, movimentosTable, remessasTable } from "@workspace/db";
import { count, sql } from "drizzle-orm";
import { requireAdmin } from "../lib/session";

const router: IRouter = Router();

router.get("/reports/movements-by-type", requireAdmin, async (_req, res): Promise<void> => {
  const rows = await db
    .select({ type: movimentosTable.type, count: count() })
    .from(movimentosTable)
    .groupBy(movimentosTable.type);

  res.json(rows.map((r) => ({ type: r.type, count: Number(r.count) })));
});

router.get("/reports/movements-by-location", requireAdmin, async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      location: movimentosTable.location,
      type: movimentosTable.type,
      count: count(),
    })
    .from(movimentosTable)
    .groupBy(movimentosTable.location, movimentosTable.type)
    .orderBy(movimentosTable.location);

  res.json(rows.map((r) => ({ location: r.location, type: r.type, count: Number(r.count) })));
});

router.get("/reports/remessas-timeline", requireAdmin, async (_req, res): Promise<void> => {
  const rows = await db.execute(sql`
    WITH days AS (
      SELECT generate_series(
        (NOW() - INTERVAL '29 days')::date,
        NOW()::date,
        '1 day'::interval
      )::date AS day
    ),
    mov_by_day AS (
      SELECT
        created_at::date AS day,
        type,
        COUNT(*) AS cnt
      FROM ${movimentosTable}
      WHERE created_at >= NOW() - INTERVAL '30 days'
      GROUP BY created_at::date, type
    )
    SELECT
      to_char(d.day, 'YYYY-MM-DD') AS date,
      COALESCE(SUM(CASE WHEN m.type = 'entrada' THEN m.cnt ELSE 0 END), 0)::int AS entradas,
      COALESCE(SUM(CASE WHEN m.type = 'transferencia' THEN m.cnt ELSE 0 END), 0)::int AS transferencias,
      COALESCE(SUM(CASE WHEN m.type = 'recebimento' THEN m.cnt ELSE 0 END), 0)::int AS recebimentos
    FROM days d
    LEFT JOIN mov_by_day m ON m.day = d.day
    GROUP BY d.day
    ORDER BY d.day
  `);

  res.json(
    (rows as unknown as Array<{ date: string; entradas: number; transferencias: number; recebimentos: number }>).map(
      (r) => ({
        date: r.date,
        entradas: Number(r.entradas),
        transferencias: Number(r.transferencias),
        recebimentos: Number(r.recebimentos),
      })
    )
  );
});

export default router;
