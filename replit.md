# Inventario Pro

App de gestión de inventario para negocios venezolanos: productos, ventas multi-producto con tasa BCV, y dashboard en tiempo real.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (import from `zod` or `@workspace/api-zod`, NOT `zod/v4` — esbuild can't resolve the subpath)
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (ESM bundle)
- Frontend: React + Vite + Wouter + TanStack Query + shadcn/ui

## Where things live

- DB schema: `lib/db/src/schema/` (products, sales, sale_items, bcv_rate)
- API spec: `lib/api-spec/openapi.yaml`
- Generated hooks: `lib/api-client-react/src/generated/`
- Generated Zod schemas: `lib/api-zod/src/generated/`
- API routes: `artifacts/api-server/src/routes/`
- Frontend pages: `artifacts/inventario/src/pages/`

## Architecture decisions

- Sales use an invoice header (`sales` table) + line items (`sale_items` table) for multi-product support
- `sale_items.product_id` uses SET NULL on delete — product deletions don't break sales history; `product_name` is snapshotted at sale time
- All prices stored as `numeric` strings in DB, converted to `Number()` in API responses
- API routes use generated Zod schemas from `@workspace/api-zod` for input validation (no inline zod imports in routes)
- BCV rate upsert: single row updated in place; creates new row if none exists

## Product

- **Dashboard** (`/`): ventas del día, valor del inventario en USD/Bs, alertas de stock bajo, top productos
- **Productos** (`/productos`): CRUD completo con edición de stock inline
- **Ventas** (`/ventas`): registro de facturas multi-producto con conversión BCV automática, historial con desglose
- **Configuración** (`/configuracion`): actualización de la tasa BCV

## User preferences

- UI completamente en español
- Solo 5 productos de prueba en la base de datos

## Gotchas

- Never import from `zod/v4` in api-server routes — esbuild can't resolve it. Use `@workspace/api-zod` generated schemas instead.
- After any spec change, run codegen before restarting the API server workflow.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
