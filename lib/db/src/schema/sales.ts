import { pgTable, text, uuid, timestamp, numeric, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { customersTable } from "./customers";
import { prescriptionsTable } from "./prescriptions";
import { usersTable } from "./users";

export const SALE_STATUSES = ["pending", "completed", "refunded"] as const;
export type SaleStatus = (typeof SALE_STATUSES)[number];

export const salesTable = pgTable("sales", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").references(() => customersTable.id),
  prescriptionId: uuid("prescription_id").references(() => prescriptionsTable.id),
  userId: uuid("user_id").notNull().references(() => usersTable.id),
  receiptNumber: text("receipt_number").notNull().unique(),
  subtotal: numeric("subtotal", { precision: 12, scale: 2 }).notNull(),
  discount: numeric("discount", { precision: 12, scale: 2 }).notNull().default("0"),
  tax: numeric("tax", { precision: 12, scale: 2 }).notNull().default("0"),
  total: numeric("total", { precision: 12, scale: 2 }).notNull(),
  status: text("status").notNull().default("completed"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("sales_customer_id_idx").on(t.customerId),
  index("sales_user_id_idx").on(t.userId),
  index("sales_status_idx").on(t.status),
  index("sales_created_at_idx").on(t.createdAt),
]);

export const insertSaleSchema = createInsertSchema(salesTable).omit({ id: true, createdAt: true, updatedAt: true, deletedAt: true });
export type InsertSale = z.infer<typeof insertSaleSchema>;
export type Sale = typeof salesTable.$inferSelect;
