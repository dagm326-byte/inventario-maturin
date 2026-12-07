import { pgTable, serial, timestamp, integer, numeric, text } from "drizzle-orm/pg-core";
import { productsTable } from "./products";

export const salesTable = pgTable("sales", {
  id: serial("id").primaryKey(),
  totalUsd: numeric("total_usd", { precision: 12, scale: 2 }).notNull(),
  totalBs: numeric("total_bs", { precision: 14, scale: 2 }).notNull(),
  bcvRate: numeric("bcv_rate", { precision: 10, scale: 4 }).notNull(),
  note: text("note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const saleItemsTable = pgTable("sale_items", {
  id: serial("id").primaryKey(),
  saleId: integer("sale_id")
    .notNull()
    .references(() => salesTable.id, { onDelete: "cascade" }),
  productId: integer("product_id").references(() => productsTable.id, {
    onDelete: "set null",
  }),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  priceUsd: numeric("price_usd", { precision: 12, scale: 2 }).notNull(),
  totalUsd: numeric("total_usd", { precision: 12, scale: 2 }).notNull(),
  totalBs: numeric("total_bs", { precision: 14, scale: 2 }).notNull(),
});

export type Sale = typeof salesTable.$inferSelect;
export type SaleItem = typeof saleItemsTable.$inferSelect;
