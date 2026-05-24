import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { remessasTable } from "./remessas";
import { usersTable } from "./users";

export const movimentosTable = pgTable("movimentos", {
  id: serial("id").primaryKey(),
  remessaId: integer("remessa_id").notNull().references(() => remessasTable.id),
  type: text("type", { enum: ["entrada", "transferencia", "recebimento"] }).notNull(),
  location: text("location").notNull(),
  notes: text("notes"),
  userId: integer("user_id").notNull().references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMovimentoSchema = createInsertSchema(movimentosTable).omit({ id: true, createdAt: true });
export type InsertMovimento = z.infer<typeof insertMovimentoSchema>;
export type Movimento = typeof movimentosTable.$inferSelect;
