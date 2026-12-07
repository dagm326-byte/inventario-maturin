import { Router } from "express";
import { db, salesTable, saleItemsTable, productsTable, bcvRateTable } from "@workspace/db";
import { eq, desc, inArray, sum } from "drizzle-orm";
import { CreateSaleBody, ListSalesQueryParams } from "@workspace/api-zod";

const router = Router();

router.get("/sales", async (req, res) => {
  const parsed = ListSalesQueryParams.safeParse(req.query);
  const limit = parsed.success && parsed.data.limit ? parsed.data.limit : 200;

  const sales = await db
    .select()
    .from(salesTable)
    .orderBy(desc(salesTable.createdAt))
    .limit(limit);

  if (sales.length === 0) {
    res.json([]);
    return;
  }

  const saleIds = sales.map((s) => s.id);
  const items = await db
    .select()
    .from(saleItemsTable)
    .where(inArray(saleItemsTable.saleId, saleIds));

  res.json(
    sales.map((sale) => ({
      id: sale.id,
      totalUsd: Number(sale.totalUsd),
      totalBs: Number(sale.totalBs),
      bcvRate: Number(sale.bcvRate),
      note: sale.note,
      createdAt: sale.createdAt.toISOString(),
      items: items
        .filter((i) => i.saleId === sale.id)
        .map((i) => ({
          id: i.id,
          saleId: i.saleId,
          productId: i.productId,
          productName: i.productName,
          quantity: i.quantity,
          priceUsd: Number(i.priceUsd),
          totalUsd: Number(i.totalUsd),
          totalBs: Number(i.totalBs),
        })),
    }))
  );
});

router.post("/sales", async (req, res) => {
  const parsed = CreateSaleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { items, note } = parsed.data;

  const [bcvRow] = await db
    .select()
    .from(bcvRateTable)
    .orderBy(desc(bcvRateTable.updatedAt))
    .limit(1);

  if (!bcvRow) {
    res.status(400).json({ error: "No hay tasa BCV configurada. Configure la tasa primero." });
    return;
  }
  const bcvRate = Number(bcvRow.rate);

  const productIds = [...new Set(items.map((i) => i.productId))];
  const products = await db
    .select()
    .from(productsTable)
    .where(inArray(productsTable.id, productIds));

  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) {
      res.status(400).json({ error: `Producto con ID ${item.productId} no encontrado` });
      return;
    }
    if (product.stock < item.quantity) {
      res.status(400).json({
        error: `Stock insuficiente para "${product.name}". Disponible: ${product.stock}`,
      });
      return;
    }
  }

  const itemsWithDetails = items.map((item) => {
    const product = products.find((p) => p.id === item.productId)!;
    const priceUsd = Number(product.priceUsd);
    const itemTotalUsd = priceUsd * item.quantity;
    const itemTotalBs = itemTotalUsd * bcvRate;
    return {
      productId: item.productId,
      productName: product.name,
      quantity: item.quantity,
      priceUsd,
      totalUsd: itemTotalUsd,
      totalBs: itemTotalBs,
      currentStock: product.stock,
    };
  });

  const totalUsd = itemsWithDetails.reduce((acc, i) => acc + i.totalUsd, 0);
  const totalBs = totalUsd * bcvRate;

  const result = await db.transaction(async (tx) => {
    const [sale] = await tx
      .insert(salesTable)
      .values({
        totalUsd: String(totalUsd),
        totalBs: String(totalBs),
        bcvRate: String(bcvRate),
        note: note ?? null,
      })
      .returning();

    const saleItemsData = itemsWithDetails.map((item) => ({
      saleId: sale.id,
      productId: item.productId,
      productName: item.productName,
      quantity: item.quantity,
      priceUsd: String(item.priceUsd),
      totalUsd: String(item.totalUsd),
      totalBs: String(item.totalBs),
    }));

    const createdItems = await tx.insert(saleItemsTable).values(saleItemsData).returning();

    for (const item of itemsWithDetails) {
      await tx
        .update(productsTable)
        .set({ stock: item.currentStock - item.quantity })
        .where(eq(productsTable.id, item.productId));
    }

    return { sale, items: createdItems };
  });

  res.status(201).json({
    id: result.sale.id,
    totalUsd: Number(result.sale.totalUsd),
    totalBs: Number(result.sale.totalBs),
    bcvRate: Number(result.sale.bcvRate),
    note: result.sale.note,
    createdAt: result.sale.createdAt.toISOString(),
    items: result.items.map((i) => ({
      id: i.id,
      saleId: i.saleId,
      productId: i.productId,
      productName: i.productName,
      quantity: i.quantity,
      priceUsd: Number(i.priceUsd),
      totalUsd: Number(i.totalUsd),
      totalBs: Number(i.totalBs),
    })),
  });
});

router.delete("/sales/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (isNaN(id)) {
    res.status(400).json({ error: "ID inválido" });
    return;
  }

  const [sale] = await db.select().from(salesTable).where(eq(salesTable.id, id));
  if (!sale) {
    res.status(404).json({ error: "Venta no encontrada" });
    return;
  }

  const items = await db.select().from(saleItemsTable).where(eq(saleItemsTable.saleId, id));

  await db.transaction(async (tx) => {
    for (const item of items) {
      if (item.productId !== null) {
        const [product] = await tx
          .select()
          .from(productsTable)
          .where(eq(productsTable.id, item.productId));
        if (product) {
          await tx
            .update(productsTable)
            .set({ stock: product.stock + item.quantity })
            .where(eq(productsTable.id, item.productId));
        }
      }
    }
    await tx.delete(saleItemsTable).where(eq(saleItemsTable.saleId, id));
    await tx.delete(salesTable).where(eq(salesTable.id, id));
  });

  res.json({ success: true, message: "Venta cancelada y stock restaurado" });
});

export default router;
