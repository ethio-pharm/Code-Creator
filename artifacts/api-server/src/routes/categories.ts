import { Router, type IRouter } from "express";
import { db, categoriesTable } from "@workspace/db";
import { isNull, asc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router: IRouter = Router();

router.get("/v1/categories", requireAuth, async (req, res) => {
  try {
    const categories = await db
      .select()
      .from(categoriesTable)
      .where(isNull(categoriesTable.deletedAt))
      .orderBy(asc(categoriesTable.name));
    res.json(categories);
  } catch (err) {
    req.log.error({ err }, "List categories error");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
