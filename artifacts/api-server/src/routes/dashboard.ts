import { Router, type IRouter } from "express";
import { db, medicinesTable, customersTable, suppliersTable, salesTable } from "@workspace/db";
import { sql, isNull, lt, lte, gte, and, eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/v1/dashboard/summary", requireAuth, async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayStr = today.toISOString();

    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const firstOfMonthStr = firstOfMonth.toISOString();

    const todayDateStr = today.toISOString().split("T")[0]!;

    const [
      medicineStats,
      customerCount,
      supplierCount,
      todaySales,
      monthlySales,
    ] = await Promise.all([
      db
        .select({
          total: sql<number>`count(*)::int`,
          lowStock: sql<number>`count(*) filter (where ${medicinesTable.quantity} <= ${medicinesTable.minimumStock} and ${medicinesTable.quantity} > 0)::int`,
          outOfStock: sql<number>`count(*) filter (where ${medicinesTable.quantity} = 0)::int`,
          expired: sql<number>`count(*) filter (where ${medicinesTable.expiryDate} < ${todayDateStr}::date)::int`,
        })
        .from(medicinesTable)
        .where(isNull(medicinesTable.deletedAt)),

      db
        .select({ count: sql<number>`count(*)::int` })
        .from(customersTable)
        .where(isNull(customersTable.deletedAt)),

      db
        .select({ count: sql<number>`count(*)::int` })
        .from(suppliersTable)
        .where(isNull(suppliersTable.deletedAt)),

      db
        .select({
          count: sql<number>`count(*)::int`,
          total: sql<number>`coalesce(sum(${salesTable.total}::numeric), 0)::float`,
        })
        .from(salesTable)
        .where(
          and(
            isNull(salesTable.deletedAt),
            eq(salesTable.status, "completed"),
            gte(salesTable.createdAt, new Date(todayStr))
          )
        ),

      db
        .select({
          total: sql<number>`coalesce(sum(${salesTable.total}::numeric), 0)::float`,
        })
        .from(salesTable)
        .where(
          and(
            isNull(salesTable.deletedAt),
            eq(salesTable.status, "completed"),
            gte(salesTable.createdAt, new Date(firstOfMonthStr))
          )
        ),
    ]);

    const ms = medicineStats[0]!;
    res.json({
      totalMedicines: ms.total,
      lowStockCount: ms.lowStock,
      expiredCount: ms.expired,
      todaySalesCount: todaySales[0]?.count ?? 0,
      todaySalesTotal: todaySales[0]?.total ?? 0,
      totalCustomers: customerCount[0]?.count ?? 0,
      totalSuppliers: supplierCount[0]?.count ?? 0,
      monthlyRevenue: monthlySales[0]?.total ?? 0,
    });
  } catch (err) {
    req.log.error({ err }, "Dashboard summary error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
