import { Router, type IRouter } from "express";
import { db, medicinesTable, categoriesTable, suppliersTable } from "@workspace/db";
import {
  eq,
  isNull,
  ilike,
  or,
  and,
  lte,
  lt,
  sql,
  count,
  asc,
  desc,
} from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import {
  CreateMedicineBody,
  UpdateMedicineBody,
  ListMedicinesQueryParams,
  SearchMedicinesQueryParams,
  GetMedicineParams,
  UpdateMedicineParams,
  DeleteMedicineParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function medicineWithFlags(m: {
  quantity: number;
  minimumStock: number;
  expiryDate: string | null;
}) {
  const today = new Date().toISOString().split("T")[0];
  return {
    ...m,
    isLowStock: m.quantity <= m.minimumStock,
    isExpired: m.expiryDate ? m.expiryDate < today : false,
  };
}

// GET /v1/medicines/search  (must be before /:id)
router.get("/v1/medicines/search", requireAuth, async (req, res) => {
  const parsed = SearchMedicinesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Query param 'q' is required" });
    return;
  }
  const q = `%${parsed.data.q}%`;
  try {
    const rows = await db
      .select({
        id: medicinesTable.id,
        categoryId: medicinesTable.categoryId,
        categoryName: categoriesTable.name,
        supplierId: medicinesTable.supplierId,
        supplierName: suppliersTable.companyName,
        name: medicinesTable.name,
        genericName: medicinesTable.genericName,
        brandName: medicinesTable.brandName,
        barcode: medicinesTable.barcode,
        batchNumber: medicinesTable.batchNumber,
        expiryDate: medicinesTable.expiryDate,
        purchasePrice: medicinesTable.purchasePrice,
        sellingPrice: medicinesTable.sellingPrice,
        quantity: medicinesTable.quantity,
        minimumStock: medicinesTable.minimumStock,
        unit: medicinesTable.unit,
        description: medicinesTable.description,
        createdAt: medicinesTable.createdAt,
      })
      .from(medicinesTable)
      .leftJoin(categoriesTable, eq(medicinesTable.categoryId, categoriesTable.id))
      .leftJoin(suppliersTable, eq(medicinesTable.supplierId, suppliersTable.id))
      .where(
        and(
          isNull(medicinesTable.deletedAt),
          or(
            ilike(medicinesTable.name, q),
            ilike(medicinesTable.genericName, q),
            ilike(medicinesTable.brandName, q),
            ilike(medicinesTable.barcode, q),
          ),
        ),
      )
      .orderBy(asc(medicinesTable.name))
      .limit(20);

    res.json(rows.map(medicineWithFlags));
  } catch (err) {
    req.log.error({ err }, "Search medicines error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /v1/medicines
router.get("/v1/medicines", requireAuth, async (req, res) => {
  const parsed = ListMedicinesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid query params" });
    return;
  }
  const { q, categoryId, lowStock, expired, page, limit } = parsed.data;
  const today = new Date().toISOString().split("T")[0];
  const offset = ((page ?? 1) - 1) * (limit ?? 50);

  try {
    const conditions = [isNull(medicinesTable.deletedAt)];

    if (q) {
      const like = `%${q}%`;
      conditions.push(
        or(
          ilike(medicinesTable.name, like),
          ilike(medicinesTable.genericName, like),
          ilike(medicinesTable.barcode, like),
          ilike(medicinesTable.brandName, like),
        )!,
      );
    }
    if (categoryId) conditions.push(eq(medicinesTable.categoryId, categoryId));
    if (lowStock) conditions.push(lte(medicinesTable.quantity, medicinesTable.minimumStock));
    if (expired) conditions.push(lt(medicinesTable.expiryDate, today));

    const where = and(...conditions);

    const [totalRow, rows] = await Promise.all([
      db.select({ count: count() }).from(medicinesTable).where(where),
      db
        .select({
          id: medicinesTable.id,
          categoryId: medicinesTable.categoryId,
          categoryName: categoriesTable.name,
          supplierId: medicinesTable.supplierId,
          supplierName: suppliersTable.companyName,
          name: medicinesTable.name,
          genericName: medicinesTable.genericName,
          brandName: medicinesTable.brandName,
          barcode: medicinesTable.barcode,
          batchNumber: medicinesTable.batchNumber,
          expiryDate: medicinesTable.expiryDate,
          purchasePrice: medicinesTable.purchasePrice,
          sellingPrice: medicinesTable.sellingPrice,
          quantity: medicinesTable.quantity,
          minimumStock: medicinesTable.minimumStock,
          unit: medicinesTable.unit,
          description: medicinesTable.description,
          createdAt: medicinesTable.createdAt,
        })
        .from(medicinesTable)
        .leftJoin(categoriesTable, eq(medicinesTable.categoryId, categoriesTable.id))
        .leftJoin(suppliersTable, eq(medicinesTable.supplierId, suppliersTable.id))
        .where(where)
        .orderBy(asc(medicinesTable.name))
        .limit(limit ?? 50)
        .offset(offset),
    ]);

    res.json({
      data: rows.map(medicineWithFlags),
      total: totalRow[0].count,
      page: page ?? 1,
      limit: limit ?? 50,
    });
  } catch (err) {
    req.log.error({ err }, "List medicines error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// POST /v1/medicines
router.post("/v1/medicines", requireAuth, async (req, res) => {
  const parsed = CreateMedicineBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Validation error" });
    return;
  }
  try {
    const [medicine] = await db
      .insert(medicinesTable)
      .values({
        ...parsed.data,
        categoryId: parsed.data.categoryId ?? null,
        supplierId: parsed.data.supplierId ?? null,
        genericName: parsed.data.genericName ?? null,
        brandName: parsed.data.brandName ?? null,
        barcode: parsed.data.barcode ?? null,
        batchNumber: parsed.data.batchNumber ?? null,
        expiryDate: parsed.data.expiryDate ?? null,
        purchasePrice: parsed.data.purchasePrice ?? "0",
        quantity: parsed.data.quantity ?? 0,
        minimumStock: parsed.data.minimumStock ?? 10,
        description: parsed.data.description ?? null,
      })
      .returning();

    res.status(201).json(medicineWithFlags(medicine));
  } catch (err) {
    req.log.error({ err }, "Create medicine error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// GET /v1/medicines/:id
router.get("/v1/medicines/:id", requireAuth, async (req, res) => {
  const parsed = GetMedicineParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    const [row] = await db
      .select({
        id: medicinesTable.id,
        categoryId: medicinesTable.categoryId,
        categoryName: categoriesTable.name,
        supplierId: medicinesTable.supplierId,
        supplierName: suppliersTable.companyName,
        name: medicinesTable.name,
        genericName: medicinesTable.genericName,
        brandName: medicinesTable.brandName,
        barcode: medicinesTable.barcode,
        batchNumber: medicinesTable.batchNumber,
        expiryDate: medicinesTable.expiryDate,
        purchasePrice: medicinesTable.purchasePrice,
        sellingPrice: medicinesTable.sellingPrice,
        quantity: medicinesTable.quantity,
        minimumStock: medicinesTable.minimumStock,
        unit: medicinesTable.unit,
        description: medicinesTable.description,
        createdAt: medicinesTable.createdAt,
      })
      .from(medicinesTable)
      .leftJoin(categoriesTable, eq(medicinesTable.categoryId, categoriesTable.id))
      .leftJoin(suppliersTable, eq(medicinesTable.supplierId, suppliersTable.id))
      .where(and(eq(medicinesTable.id, parsed.data.id), isNull(medicinesTable.deletedAt)))
      .limit(1);

    if (!row) {
      res.status(404).json({ error: "Medicine not found" });
      return;
    }
    res.json(medicineWithFlags(row));
  } catch (err) {
    req.log.error({ err }, "Get medicine error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// PUT /v1/medicines/:id
router.put("/v1/medicines/:id", requireAuth, async (req, res) => {
  const paramsParsed = UpdateMedicineParams.safeParse(req.params);
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  const bodyParsed = UpdateMedicineBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.issues[0]?.message ?? "Validation error" });
    return;
  }
  try {
    const [updated] = await db
      .update(medicinesTable)
      .set({ ...bodyParsed.data, updatedAt: sql`now()` })
      .where(and(eq(medicinesTable.id, paramsParsed.data.id), isNull(medicinesTable.deletedAt)))
      .returning();

    if (!updated) {
      res.status(404).json({ error: "Medicine not found" });
      return;
    }
    res.json(medicineWithFlags(updated));
  } catch (err) {
    req.log.error({ err }, "Update medicine error");
    res.status(500).json({ error: "Internal server error" });
  }
});

// DELETE /v1/medicines/:id
router.delete("/v1/medicines/:id", requireAuth, async (req, res) => {
  const parsed = DeleteMedicineParams.safeParse(req.params);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid ID" });
    return;
  }
  try {
    const [deleted] = await db
      .update(medicinesTable)
      .set({ deletedAt: sql`now()` })
      .where(and(eq(medicinesTable.id, parsed.data.id), isNull(medicinesTable.deletedAt)))
      .returning({ id: medicinesTable.id });

    if (!deleted) {
      res.status(404).json({ error: "Medicine not found" });
      return;
    }
    res.json({ success: true, message: "Medicine deleted" });
  } catch (err) {
    req.log.error({ err }, "Delete medicine error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
