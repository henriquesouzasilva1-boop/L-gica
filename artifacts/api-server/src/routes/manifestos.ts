import { Router, type IRouter } from "express";
import { db, manifestosTable, manifestoRemessasTable, remessasTable, movimentosTable, usersTable } from "@workspace/db";
import { eq, inArray, count, sql } from "drizzle-orm";
import { requireAuth } from "../lib/session";
import { logger } from "../lib/logger";

const router: IRouter = Router();

function pad(n: number, len: number) {
  return String(n).padStart(len, "0");
}

async function generateManifestoNumber(type: string): Promise<string> {
  const prefix = type === "transferencia" ? "TRF" : "REC";
  const now = new Date();
  const datePart = `${now.getFullYear()}${pad(now.getMonth() + 1, 2)}${pad(now.getDate(), 2)}`;
  const [row] = await db
    .select({ count: count() })
    .from(manifestosTable)
    .where(sql`date(${manifestosTable.createdAt}) = current_date`);
  const seq = (Number(row?.count ?? 0) + 1);
  return `${prefix}-${datePart}-${pad(seq, 3)}`;
}

function formatManifesto(
  m: typeof manifestosTable.$inferSelect,
  createdByName: string | null,
  totalRemessas: number
) {
  return {
    id: m.id,
    number: m.number,
    type: m.type,
    origin: m.origin,
    destination: m.destination,
    vehicle: m.vehicle ?? null,
    driver: m.driver ?? null,
    notes: m.notes ?? null,
    status: m.status,
    createdBy: m.createdBy,
    createdByName: createdByName ?? null,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt ? m.updatedAt.toISOString() : null,
    totalRemessas,
  };
}

function formatRemessa(r: typeof remessasTable.$inferSelect, createdByName?: string | null) {
  return {
    id: r.id,
    code: r.code,
    description: r.description,
    status: r.status,
    currentLocation: r.currentLocation,
    createdBy: r.createdBy,
    createdByName: createdByName ?? null,
    createdAt: r.createdAt.toISOString(),
    updatedAt: r.updatedAt ? r.updatedAt.toISOString() : null,
  };
}

router.get("/manifestos", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      manifesto: manifestosTable,
      createdByName: usersTable.name,
      count: count(manifestoRemessasTable.id),
    })
    .from(manifestosTable)
    .leftJoin(usersTable, eq(manifestosTable.createdBy, usersTable.id))
    .leftJoin(manifestoRemessasTable, eq(manifestoRemessasTable.manifestoId, manifestosTable.id))
    .groupBy(manifestosTable.id, usersTable.name)
    .orderBy(sql`${manifestosTable.createdAt} desc`);

  res.json(
    rows.map((r) =>
      formatManifesto(r.manifesto, r.createdByName ?? null, Number(r.count))
    )
  );
});

router.post("/manifestos", requireAuth, async (req, res): Promise<void> => {
  const { type, origin, destination, vehicle, driver, notes, remessaIds } = req.body as {
    type: "transferencia" | "recebimento";
    origin: string;
    destination: string;
    vehicle?: string;
    driver?: string;
    notes?: string;
    remessaIds: number[];
  };

  if (!type || !origin || !destination || !Array.isArray(remessaIds) || remessaIds.length === 0) {
    res.status(400).json({ error: "Campos obrigatórios: type, origin, destination, remessaIds" });
    return;
  }

  const number = await generateManifestoNumber(type);

  const [manifesto] = await db
    .insert(manifestosTable)
    .values({
      number,
      type,
      origin,
      destination,
      vehicle: vehicle ?? null,
      driver: driver ?? null,
      notes: notes ?? null,
      status: "aberto",
      createdBy: req.userId!,
    })
    .returning();

  await db.insert(manifestoRemessasTable).values(
    remessaIds.map((rid) => ({ manifestoId: manifesto.id, remessaId: rid }))
  );

  const newStatus = (type === "transferencia" ? "em_transferencia" : "recebido") as typeof remessasTable.$inferSelect["status"];
  const movType = (type === "transferencia" ? "transferencia" : "recebimento") as "transferencia" | "recebimento";

  await db
    .update(remessasTable)
    .set({ status: newStatus as typeof remessasTable.$inferSelect["status"], currentLocation: destination })
    .where(inArray(remessasTable.id, remessaIds));

  await db.insert(movimentosTable).values(
    remessaIds.map((rid) => ({
      remessaId: rid,
      type: movType,
      location: destination,
      notes: `Manifesto ${number}`,
      userId: req.userId!,
    }))
  );

  const remessaRows = await db
    .select({ remessa: remessasTable, createdByName: usersTable.name })
    .from(remessasTable)
    .leftJoin(usersTable, eq(remessasTable.createdBy, usersTable.id))
    .where(inArray(remessasTable.id, remessaIds));

  const [creator] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));

  res.status(201).json({
    ...formatManifesto(manifesto, creator?.name ?? null, remessaIds.length),
    remessas: remessaRows.map((r) => formatRemessa(r.remessa, r.createdByName)),
  });
});

router.get("/manifestos/:id", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "ID inválido" }); return; }

  const [row] = await db
    .select({ manifesto: manifestosTable, createdByName: usersTable.name })
    .from(manifestosTable)
    .leftJoin(usersTable, eq(manifestosTable.createdBy, usersTable.id))
    .where(eq(manifestosTable.id, id));

  if (!row) { res.status(404).json({ error: "Manifesto não encontrado" }); return; }

  const mrRows = await db
    .select({ remessa: remessasTable, createdByName: usersTable.name })
    .from(manifestoRemessasTable)
    .innerJoin(remessasTable, eq(manifestoRemessasTable.remessaId, remessasTable.id))
    .leftJoin(usersTable, eq(remessasTable.createdBy, usersTable.id))
    .where(eq(manifestoRemessasTable.manifestoId, id));

  res.json({
    ...formatManifesto(row.manifesto, row.createdByName ?? null, mrRows.length),
    remessas: mrRows.map((r) => formatRemessa(r.remessa, r.createdByName)),
  });
});

router.post("/manifestos/:id/concluir", requireAuth, async (req, res): Promise<void> => {
  const raw = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(raw, 10);
  if (isNaN(id)) { res.status(400).json({ error: "ID inválido" }); return; }

  const [row] = await db.select().from(manifestosTable).where(eq(manifestosTable.id, id));
  if (!row) { res.status(404).json({ error: "Manifesto não encontrado" }); return; }
  if (row.status === "concluido") { res.status(400).json({ error: "Manifesto já concluído" }); return; }

  const [updated] = await db
    .update(manifestosTable)
    .set({ status: "concluido" })
    .where(eq(manifestosTable.id, id))
    .returning();

  const mrRows = await db
    .select({ remessa: remessasTable, createdByName: usersTable.name })
    .from(manifestoRemessasTable)
    .innerJoin(remessasTable, eq(manifestoRemessasTable.remessaId, remessasTable.id))
    .leftJoin(usersTable, eq(remessasTable.createdBy, usersTable.id))
    .where(eq(manifestoRemessasTable.manifestoId, id));

  const [creator] = await db.select().from(usersTable).where(eq(usersTable.id, updated.createdBy));

  res.json({
    ...formatManifesto(updated, creator?.name ?? null, mrRows.length),
    remessas: mrRows.map((r) => formatRemessa(r.remessa, r.createdByName)),
  });
});

export default router;
