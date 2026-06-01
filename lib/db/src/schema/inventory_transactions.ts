import { pgTable, text, uuid, timestamp, integer, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { medicinesTable } from "./medicines";
import { usersTable } from "./users";

export const INVENTORY_TRANSACTION_TYPES = [
  "stock_in",
  "stock_out",
  "adjustment",
  "sale",
  "purchase",
  "transfer",
] as const;
export type InventoryTransactionType = (typeof INVENTORY_TRANSACTION_TYPES)[number];

export const inventoryTransactionsTable = pgTable("inventory_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  medicineId: uuid("medicine_id").notNull().references(() => medicinesTable.id),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  transactionType: text("transaction_type").notNull(),
  quantity: integer("quantity").notNull(),
  quantityBefore: integer("quantity_before").notNull(),
  quantityAfter: integer("quantity_after").notNull(),
  referenceId: uuid("reference_id"),
  referenceType: text("reference_type"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("inventory_transactions_medicine_id_idx").on(t.medicineId),
  index("inventory_transactions_user_id_idx").on(t.userId),
  index("inventory_transactions_type_idx").on(t.transactionType),
  index("inventory_transactions_created_at_idx").on(t.createdAt),
]);

export const insertInventoryTransactionSchema = createInsertSchema(inventoryTransactionsTable).omit({ id: true, createdAt: true });
export type InsertInventoryTransaction = z.infer<typeof insertInventoryTransactionSchema>;
export type InventoryTransaction = typeof inventoryTransactionsTable.$inferSelect;
