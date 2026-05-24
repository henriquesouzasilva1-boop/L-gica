import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const remessasTable = pgTable("remessas", {
  id: serial("id").primaryKey(),
  code: text("code").notNull().unique(),
  description: text("description").notNull(),
  status: text("status", { enum: ["em_estoque", "em_transferencia", "recebido", "aguardando"] }).notNull().default("aguardando"),
  currentLocation: text("current_location").notNull(),
  createdBy: integer("created_by").notNull().references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertRemessaSchema = createInsertSchema(remessasTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertRemessa = z.infer<typeof insertRemessaSchema>;
export type Remessa = typeof remessasTable.$inferSelect;
