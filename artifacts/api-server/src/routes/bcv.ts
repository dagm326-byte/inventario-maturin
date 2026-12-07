import { Router } from "express";
import { db, bcvRateTable } from "@workspace/db";
import { desc, eq } from "drizzle-orm";
import { UpdateBcvRateBody } from "@workspace/api-zod";

const router = Router();

router.get("/bcv-rate", async (_req, res) => {
  const [rate] = await db.select().from(bcvRateTable).orderBy(desc(bcvRateTable.updatedAt)).limit(1);
  if (!rate) {
    res.status(404).json({ error: "No hay tasa BCV configurada" });
    return;
  }
  res.json({
    id: rate.id,
    rate: Number(rate.rate),
    updatedAt: rate.updatedAt.toISOString(),
  });
});

router.put("/bcv-rate", async (req, res) => {
  const parsed = UpdateBcvRateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [existing] = await db
    .select()
    .from(bcvRateTable)
    .orderBy(desc(bcvRateTable.updatedAt))
    .limit(1);

  let rate;
  if (existing) {
    [rate] = await db
      .update(bcvRateTable)
      .set({ rate: String(parsed.data.rate), updatedAt: new Date() })
      .where(eq(bcvRateTable.id, existing.id))
      .returning();
  } else {
    [rate] = await db
      .insert(bcvRateTable)
      .values({ rate: String(parsed.data.rate) })
      .returning();
  }
  res.json({
    id: rate.id,
    rate: Number(rate.rate),
    updatedAt: rate.updatedAt.toISOString(),
  });
});

export default router;
