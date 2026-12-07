import { Router } from "express";
import { db, productsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  CreateProductBody,
  UpdateProductBody,
  GetProductParams,
  UpdateProductParams,
  DeleteProductParams,
} from "@workspace/api-zod";

const router = Router();

router.get("/products", async (req, res) => {
  const products = await db.select().from(productsTable).orderBy(productsTable.name);
  res.json(
    products.map((p) => ({
      ...p,
      costUsd: Number(p.costUsd),
      priceUsd: Number(p.priceUsd),
      createdAt: p.createdAt.toISOString(),
    }))
  );
});

router.post("/products", async (req, res) => {
  const parsed = CreateProductBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const { name, description, category, costUsd, priceUsd, stock } = parsed.data;
  const [product] = await db
    .insert(productsTable)
    .values({
      name,
      description: description ?? null,
      category,
      costUsd: String(costUsd),
      priceUsd: String(priceUsd),
      stock: stock ?? 0,
    })
    .returning();
  res.status(201).json({
    ...product,
    costUsd: Number(product.costUsd),
    priceUsd: Number(product.priceUsd),
    createdAt: product.createdAt.toISOString(),
  });
});

router.get("/products/:id", async (req, res) => {
  const parsed = GetProductParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "ID inválido" });
    return;
  }
  const [product] = await db.select().from(productsTable).where(eq(productsTable.id, parsed.data.id));
  if (!product) {
    res.status(404).json({ error: "Producto no encontrado" });
    return;
  }
  res.json({
    ...product,
    costUsd: Number(product.costUsd),
    priceUsd: Number(product.priceUsd),
    createdAt: product.createdAt.toISOString(),
  });
});

router.patch("/products/:id", async (req, res) => {
  const paramsParsed = UpdateProductParams.safeParse({ id: Number(req.params.id) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "ID inválido" });
    return;
  }
  const bodyParsed = UpdateProductBody.safeParse(req.body);
  if (!bodyParsed.success) {
    res.status(400).json({ error: bodyParsed.error.message });
    return;
  }

  const updates: Record<string, unknown> = {};
  const data = bodyParsed.data;
  if (data.name !== undefined) updates.name = data.name;
  if (data.description !== undefined) updates.description = data.description;
  if (data.category !== undefined) updates.category = data.category;
  if (data.costUsd !== undefined) updates.costUsd = String(data.costUsd);
  if (data.priceUsd !== undefined) updates.priceUsd = String(data.priceUsd);
  if (data.stock !== undefined) updates.stock = data.stock;

  if (Object.keys(updates).length === 0) {
    res.status(400).json({ error: "No hay campos para actualizar" });
    return;
  }

  const [product] = await db
    .update(productsTable)
    .set(updates)
    .where(eq(productsTable.id, paramsParsed.data.id))
    .returning();

  if (!product) {
    res.status(404).json({ error: "Producto no encontrado" });
    return;
  }
  res.json({
    ...product,
    costUsd: Number(product.costUsd),
    priceUsd: Number(product.priceUsd),
    createdAt: product.createdAt.toISOString(),
  });
});

router.delete("/products/:id", async (req, res) => {
  const parsed = DeleteProductParams.safeParse({ id: Number(req.params.id) });
  if (!parsed.success) {
    res.status(400).json({ error: "ID inválido" });
    return;
  }
  const [deleted] = await db
    .delete(productsTable)
    .where(eq(productsTable.id, parsed.data.id))
    .returning();
  if (!deleted) {
    res.status(404).json({ error: "Producto no encontrado" });
    return;
  }
  res.status(204).send();
});

export default router;
