import { Router, type IRouter } from "express";
import { db, remessasTable, movimentosTable, usersTable } from "@workspace/db";
import { eq, gte, count, sql } from "drizzle-orm";
import { requireAuth } from "../lib/session";

const router: IRouter = Router();

router.get("/dashboard/summary", requireAuth, async (_req, res): Promise<void> => {
  const [totalRemessasRow] = await db.select({ count: count() }).from(remessasTable);
  const [totalUsuariosRow] = await db.select({ count: count() }).from(usersTable).where(eq(usersTable.active, true));

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [remessasHojeRow] = await db
    .select({ count: count() })
    .from(remessasTable)
    .where(gte(remessasTable.createdAt, today));

  const [emTransferenciaRow] = await db
    .select({ count: count() })
    .from(remessasTable)
    .where(eq(remessasTable.status, "em_transferencia"));

  res.json({
    totalRemessas: Number(totalRemessasRow?.count ?? 0),
    totalUsuarios: Number(totalUsuariosRow?.count ?? 0),
    remessasHoje: Number(remessasHojeRow?.count ?? 0),
    emTransferencia: Number(emTransferenciaRow?.count ?? 0),
  });
});

router.get("/dashboard/recent-activity", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: movimentosTable.id,
      remessaCode: remessasTable.code,
      movimentoType: movimentosTable.type,
      location: movimentosTable.location,
      userName: usersTable.name,
      createdAt: movimentosTable.createdAt,
    })
    .from(movimentosTable)
    .leftJoin(remessasTable, eq(movimentosTable.remessaId, remessasTable.id))
    .leftJoin(usersTable, eq(movimentosTable.userId, usersTable.id))
    .orderBy(sql`${movimentosTable.createdAt} desc`)
    .limit(20);

  res.json(
    rows.map((r) => ({
      id: r.id,
      remessaCode: r.remessaCode ?? "",
      movimentoType: r.movimentoType,
      location: r.location,
      userName: r.userName ?? "",
      createdAt: r.createdAt.toISOString(),
    }))
  );
});

router.get("/dashboard/status-breakdown", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      status: remessasTable.status,
      count: count(),
    })
    .from(remessasTable)
    .groupBy(remessasTable.status);

  res.json(rows.map((r) => ({ status: r.status, count: Number(r.count) })));
});

export default router;
