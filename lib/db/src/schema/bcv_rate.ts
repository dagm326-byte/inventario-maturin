import { pgTable, serial, timestamp, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const bcvRateTable = pgTable("bcv_rate", {
  id: serial("id").primaryKey(),
  rate: numeric("rate", { precision: 12, scale: 2 }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertBcvRateSchema = createInsertSchema(bcvRateTable).omit({ id: true, updatedAt: true });
export type InsertBcvRate = z.infer<typeof insertBcvRateSchema>;
export type BcvRate = typeof bcvRateTable.$inferSelect;
