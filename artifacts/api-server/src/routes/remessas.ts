import { Router, type IRouter } from "express";
import { db, remessasTable, movimentosTable, usersTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import {
  CreateRemessaBody,
  GetRemessaParams,
  GetRemessaResponse,
  UpdateRemessaParams,
  UpdateRemessaBody,
  UpdateRemessaResponse,
  ListRemessasResponse,
  ListMovimentosParams,
  ListMovimentosResponse,
  CreateMovimentoParams,
  CreateMovimentoBody,
} from "@workspace/api-zod";
import { requireAuth } from "../lib/session";

const router: IRouter = Router();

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

function formatMovimento(
  m: typeof movimentosTable.$inferSelect,
  userName?: string | null
) {
  return {
    id: m.id,
    remessaId: m.remessaId,
    type: m.type,
    location: m.location,
    notes: m.notes ?? null,
    userId: m.userId,
    userName: userName ?? null,
    createdAt: m.createdAt.toISOString(),
  };
}

router.get("/remessas", requireAuth, async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      remessa: remessasTable,
      createdByName: usersTable.name,
    })
    .from(remessasTable)
    .leftJoin(usersTable, eq(remessasTable.createdBy, usersTable.id))
    .orderBy(desc(remessasTable.createdAt));

  const result = rows.map((r) => formatRemessa(r.remessa, r.createdByName));
  res.json(ListRemessasResponse.parse(result));
});

router.post("/remessas", requireAuth, async (req, res): Promise<void> => {
  const parsed = CreateRemessaBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [remessa] = await db
    .insert(remessasTable)
    .values({
      code: parsed.data.code,
      description: parsed.data.description,
      currentLocation: parsed.data.currentLocation,
      createdBy: req.userId!,
      status: "em_estoque",
    })
    .returning();

  await db.insert(movimentosTable).values({
    remessaId: remessa.id,
    type: "entrada",
    location: parsed.data.currentLocation,
    userId: req.userId!,
    notes: "Remessa criada",
  });

  res.status(201).json(GetRemessaResponse.parse(formatRemessa(remessa)));
});

router.get("/remessas/:id", requireAuth, async (req, res): Promise<void> => {
  const params = GetRemessaParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [row] = await db
    .select({ remessa: remessasTable, createdByName: usersTable.name })
    .from(remessasTable)
    .leftJoin(usersTable, eq(remessasTable.createdBy, usersTable.id))
    .where(eq(remessasTable.id, params.data.id));

  if (!row) {
    res.status(404).json({ error: "Remessa não encontrada" });
    return;
  }

  const movRows = await db
    .select({ mov: movimentosTable, userName: usersTable.name })
    .from(movimentosTable)
    .leftJoin(usersTable, eq(movimentosTable.userId, usersTable.id))
    .where(eq(movimentosTable.remessaId, params.data.id))
    .orderBy(desc(movimentosTable.createdAt));

  const movimentos = movRows.map((m) => formatMovimento(m.mov, m.userName));

  const detail = {
    ...formatRemessa(row.remessa, row.createdByName),
    movimentos,
  };

  res.json(GetRemessaResponse.parse(detail));
});

router.patch("/remessas/:id", requireAuth, async (req, res): Promise<void> => {
  const params = UpdateRemessaParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateRemessaBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.description != null) updates["description"] = parsed.data.description;
  if (parsed.data.status != null) updates["status"] = parsed.data.status;
  if (parsed.data.currentLocation != null) updates["currentLocation"] = parsed.data.currentLocation;

  const [remessa] = await db
    .update(remessasTable)
    .set(updates)
    .where(eq(remessasTable.id, params.data.id))
    .returning();

  if (!remessa) {
    res.status(404).json({ error: "Remessa não encontrada" });
    return;
  }

  res.json(UpdateRemessaResponse.parse(formatRemessa(remessa)));
});

router.get("/remessas/:id/movimentos", requireAuth, async (req, res): Promise<void> => {
  const params = ListMovimentosParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db
    .select({ mov: movimentosTable, userName: usersTable.name })
    .from(movimentosTable)
    .leftJoin(usersTable, eq(movimentosTable.userId, usersTable.id))
    .where(eq(movimentosTable.remessaId, params.data.id))
    .orderBy(desc(movimentosTable.createdAt));

  res.json(ListMovimentosResponse.parse(rows.map((r) => formatMovimento(r.mov, r.userName))));
});

router.post("/remessas/:id/movimentos", requireAuth, async (req, res): Promise<void> => {
  const params = CreateMovimentoParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CreateMovimentoBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(remessasTable)
    .where(eq(remessasTable.id, params.data.id));

  if (!existing) {
    res.status(404).json({ error: "Remessa não encontrada" });
    return;
  }

  const statusMap: Record<string, string> = {
    entrada: "em_estoque",
    transferencia: "em_transferencia",
    recebimento: "recebido",
  };

  await db
    .update(remessasTable)
    .set({
      status: statusMap[parsed.data.type] as typeof remessasTable.$inferSelect["status"],
      currentLocation: parsed.data.location,
    })
    .where(eq(remessasTable.id, params.data.id));

  const [mov] = await db
    .insert(movimentosTable)
    .values({
      remessaId: params.data.id,
      type: parsed.data.type,
      location: parsed.data.location,
      notes: parsed.data.notes ?? null,
      userId: req.userId!,
    })
    .returning();

  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.userId!));

  res.status(201).json(formatMovimento(mov, user?.name ?? null));
});

export default router;
