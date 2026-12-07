import { Router } from "express";
import { db, salesTable, saleItemsTable, productsTable, bcvRateTable } from "@workspace/db";
import { desc, sql, eq, sum, count } from "drizzle-orm";

const router = Router();

router.get("/dashboard", async (_req, res) => {
  const [bcvRow] = await db
    .select()
    .from(bcvRateTable)
    .orderBy(desc(bcvRateTable.updatedAt))
    .limit(1);
  const bcvRate = bcvRow ? Number(bcvRow.rate) : 0;

  const products = await db.select().from(productsTable);
  const totalProducts = products.length;

  let totalStockValueUsd = 0;
  for (const p of products) {
    totalStockValueUsd += Number(p.priceUsd) * p.stock;
  }
  const totalStockValueBs = totalStockValueUsd * bcvRate;
  const lowStockProducts = products.filter((p) => p.stock <= 5).length;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const todaySalesRows = await db
    .select({
      totalUsd: sum(salesTable.totalUsd),
      totalBs: sum(salesTable.totalBs),
    })
    .from(salesTable)
    .where(sql`${salesTable.createdAt} >= ${today}`);

  const todaySalesUsd = Number(todaySalesRows[0]?.totalUsd ?? 0);
  const todaySalesBs = Number(todaySalesRows[0]?.totalBs ?? 0);

  const allSalesRows = await db
    .select({
      totalUsd: sum(salesTable.totalUsd),
      totalBs: sum(salesTable.totalBs),
    })
    .from(salesTable);

  const totalSalesUsd = Number(allSalesRows[0]?.totalUsd ?? 0);
  const totalSalesBs = Number(allSalesRows[0]?.totalBs ?? 0);

  const topProductRows = await db
    .select({
      productId: saleItemsTable.productId,
      productName: saleItemsTable.productName,
      totalSold: sum(saleItemsTable.quantity),
      totalUsd: sum(saleItemsTable.totalUsd),
    })
    .from(saleItemsTable)
    .groupBy(saleItemsTable.productId, saleItemsTable.productName)
    .orderBy(desc(sum(saleItemsTable.totalUsd)))
    .limit(5);

  const topProducts = topProductRows.map((r) => ({
    productId: r.productId,
    productName: r.productName ?? "Producto eliminado",
    totalSold: Number(r.totalSold ?? 0),
    totalUsd: Number(r.totalUsd ?? 0),
  }));

  res.json({
    bcvRate,
    totalProducts,
    totalStockValueUsd,
    totalStockValueBs,
    lowStockProducts,
    todaySalesUsd,
    todaySalesBs,
    totalSalesUsd,
    totalSalesBs,
    topProducts,
  });
});

export default router;
