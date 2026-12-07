import { useGetDashboard } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, AlertTriangle, Wallet, Package, ShoppingBag, DollarSign, Trophy } from "lucide-react";

function fmt(val: number | null | undefined, decimals = 2) {
  return (Number(val) || 0).toFixed(decimals);
}

interface KPICardProps {
  label: string;
  value: string;
  sub?: string;
  icon: React.ElementType;
  gradient: string;
  testId?: string;
}

function KPICard({ label, value, sub, icon: Icon, gradient, testId }: KPICardProps) {
  return (
    <div className={`relative overflow-hidden rounded-2xl p-5 text-white shadow-sm ${gradient}`}>
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-widest opacity-80">{label}</p>
          <p className="mt-1 text-3xl font-bold truncate" data-testid={testId}>{value}</p>
          {sub && <p className="mt-0.5 text-sm opacity-75">{sub}</p>}
        </div>
        <div className="rounded-xl bg-white/20 p-2.5 shrink-0 ml-3">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {/* decorative circle */}
      <div className="pointer-events-none absolute -bottom-4 -right-4 h-24 w-24 rounded-full bg-white/10" />
    </div>
  );
}

export default function DashboardPage() {
  const { data: d, isLoading } = useGetDashboard();

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-56" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
        <Skeleton className="h-64 rounded-2xl" />
      </div>
    );
  }

  if (!d) return <p className="text-muted-foreground">Error al cargar el panel.</p>;

  return (
    <div className="space-y-8">

      {/* ── Encabezado ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Resumen del Negocio</h1>
          <p className="text-sm text-muted-foreground mt-1">Vista general de hoy y del inventario</p>
        </div>
        <div
          className="flex items-center gap-2 text-sm bg-primary/10 text-primary border border-primary/20 px-4 py-2 rounded-full w-fit font-medium"
          data-testid="dashboard-bcv-rate"
        >
          <DollarSign className="h-4 w-4" />
          Tasa BCV: <strong>Bs. {fmt(d.bcvRate)}</strong>
        </div>
      </div>

      {/* ── KPI grid ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KPICard
          label="Ventas de hoy"
          value={`$${fmt(d.todaySalesUsd)}`}
          sub={`Bs. ${fmt(d.todaySalesBs)}`}
          icon={TrendingUp}
          gradient="bg-gradient-to-br from-emerald-500 to-emerald-700"
          testId="dashboard-today-sales-usd"
        />
        <KPICard
          label="Ventas históricas"
          value={`$${fmt(d.totalSalesUsd)}`}
          sub={`Bs. ${fmt(d.totalSalesBs)}`}
          icon={ShoppingBag}
          gradient="bg-gradient-to-br from-blue-500 to-blue-700"
          testId="dashboard-all-time-sales-usd"
        />
        <KPICard
          label="Valor del inventario"
          value={`$${fmt(d.totalStockValueUsd)}`}
          sub={`Bs. ${fmt(d.totalStockValueBs)}`}
          icon={Wallet}
          gradient="bg-gradient-to-br from-violet-500 to-violet-700"
          testId="dashboard-total-stock-usd"
        />
        <KPICard
          label="Total de productos"
          value={String(d.totalProducts ?? 0)}
          icon={Package}
          gradient="bg-gradient-to-br from-amber-500 to-amber-600"
          testId="dashboard-total-products"
        />
        <KPICard
          label="Stock bajo"
          value={String(d.lowStockProducts ?? 0)}
          sub="Productos por agotarse"
          icon={AlertTriangle}
          gradient="bg-gradient-to-br from-rose-500 to-rose-700"
          testId="dashboard-low-stock"
        />
      </div>

      {/* ── Top productos ── */}
      <div className="rounded-2xl border bg-card overflow-hidden shadow-sm">
        <div className="flex items-center gap-2 px-6 py-4 border-b">
          <Trophy className="h-5 w-5 text-amber-500" />
          <h2 className="font-semibold text-base">Productos Más Vendidos</h2>
        </div>

        {(d.topProducts ?? []).length === 0 ? (
          <div className="py-12 text-center text-muted-foreground text-sm">
            No hay ventas registradas aún. ¡Registra tu primera venta!
          </div>
        ) : (
          <div className="divide-y">
            {(d.topProducts ?? []).map((item, i) => {
              const max = Number((d.topProducts ?? [])[0]?.totalSold ?? 1);
              const pct = Math.round((Number(item.totalSold) / max) * 100);
              return (
                <div
                  key={i}
                  className="flex items-center gap-4 px-6 py-3.5"
                  data-testid={`dashboard-top-product-${i}`}
                >
                  <span
                    className={`text-sm font-bold w-6 shrink-0 ${
                      i === 0 ? "text-amber-500" : i === 1 ? "text-slate-400" : "text-orange-600"
                    }`}
                  >
                    #{i + 1}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="font-medium text-sm truncate pr-2">{item.productName}</span>
                      <span className="text-xs text-muted-foreground shrink-0">
                        {item.totalSold} uds · <span className="font-semibold text-primary">${fmt(item.totalUsd)}</span>
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
}
