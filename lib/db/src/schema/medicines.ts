import { pgTable, text, uuid, timestamp, numeric, integer, date, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { categoriesTable } from "./categories";
import { suppliersTable } from "./suppliers";

export const medicinesTable = pgTable("medicines", {
  id: uuid("id").primaryKey().defaultRandom(),
  categoryId: uuid("category_id").references(() => categoriesTable.id),
  supplierId: uuid("supplier_id").references(() => suppliersTable.id),
  name: text("name").notNull(),
  genericName: text("generic_name"),
  brandName: text("brand_name"),
  barcode: text("barcode").unique(),
  batchNumber: text("batch_number"),
  expiryDate: date("expiry_date"),
  purchasePrice: numeric("purchase_price", { precision: 12, scale: 2 }).notNull().default("0"),
  sellingPrice: numeric("selling_price", { precision: 12, scale: 2 }).notNull(),
  quantity: integer("quantity").notNull().default(0),
  minimumStock: integer("minimum_stock").notNull().default(10),
  unit: text("unit").notNull().default("tablet"),
  description: text("description"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("medicines_category_id_idx").on(t.categoryId),
  index("medicines_supplier_id_idx").on(t.supplierId),
  index("medicines_barcode_idx").on(t.barcode),
  index("medicines_expiry_date_idx").on(t.expiryDate),
  index("medicines_quantity_idx").on(t.quantity),
]);

export const insertMedicineSchema = createInsertSchema(medicinesTable).omit({ id: true, createdAt: true, updatedAt: true, deletedAt: true });
export type InsertMedicine = z.infer<typeof insertMedicineSchema>;
export type Medicine = typeof medicinesTable.$inferSelect;
