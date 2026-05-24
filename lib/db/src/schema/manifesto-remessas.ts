import { pgTable, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { manifestosTable } from "./manifestos";
import { remessasTable } from "./remessas";

export const manifestoRemessasTable = pgTable("manifesto_remessas", {
  id: serial("id").primaryKey(),
  manifestoId: integer("manifesto_id").notNull().references(() => manifestosTable.id),
  remessaId: integer("remessa_id").notNull().references(() => remessasTable.id),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ManifestoRemessa = typeof manifestoRemessasTable.$inferSelect;
