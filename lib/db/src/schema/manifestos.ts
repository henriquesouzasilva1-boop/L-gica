import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const manifestosTable = pgTable("manifestos", {
  id: serial("id").primaryKey(),
  number: text("number").notNull().unique(),
  type: text("type", { enum: ["transferencia", "recebimento"] }).notNull(),
  origin: text("origin").notNull(),
  destination: text("destination").notNull(),
  vehicle: text("vehicle"),
  driver: text("driver"),
  notes: text("notes"),
  status: text("status", { enum: ["aberto", "concluido"] }).notNull().default("aberto"),
  createdBy: integer("created_by").notNull().references(() => usersTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertManifestoSchema = createInsertSchema(manifestosTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertManifesto = z.infer<typeof insertManifestoSchema>;
export type Manifesto = typeof manifestosTable.$inferSelect;
