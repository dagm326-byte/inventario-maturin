import { useState } from "react";
import {
  useListProducts,
  useListSales,
  useCreateSale,
  useGetBcvRate,
  getListSalesQueryKey,
  getListProductsQueryKey,
  getGetDashboardQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Product } from "@workspace/api-client-react/src/generated/api.schemas";
import {
  ShoppingCart, Plus, Minus, Trash2, Search,
  FileText, XCircle, CheckCircle2, ClipboardList,
} from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

interface CartItem { product: Product; quantity: number }

interface SaleItem { productName: string; quantity: number }
interface Sale {
  id: number; totalUsd: number; totalBs: number;
  bcvRate: number; note?: string | null;
  createdAt: string; items: SaleItem[];
}

export default function VentasPage() {
  const { data: products } = useListProducts();
  const { data: sales, isLoading: isLoadingSales } = useListSales();
  const { data: bcvRate } = useGetBcvRate();
  const createSaleMutation = useCreateSale();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [note, setNote] = useState("");

  /* ── Cancelar venta ── */
  const cancelSaleMutation = useMutation({
    mutationFn: async (saleId: number) => {
      const res = await fetch(`/api/sales/${saleId}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error ?? "Error al cancelar la venta");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
      toast({ title: "Venta cancelada y stock restaurado" });
    },
    onError: (err: Error) => toast({ title: err.message, variant: "destructive" }),
  });

  const filteredProducts = products?.filter(
    (p) => p.stock > 0 &&
      (p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.category.toLowerCase().includes(search.toLowerCase()))
  );

  /* ── Carrito helpers ── */
  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast({ title: "Stock insuficiente", variant: "destructive" }); return prev;
        }
        return prev.map((i) => i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i);
      }
      toast({ title: `${product.name} agregado`, description: "Producto añadido a la factura" });
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQty = (productId: number, delta: number) => {
    setCart((prev) => prev.map((i) => {
      if (i.product.id !== productId) return i;
      const newQty = i.quantity + delta;
      if (newQty < 1) return i;
      if (newQty > i.product.stock) { toast({ title: "Stock insuficiente", variant: "destructive" }); return i; }
      return { ...i, quantity: newQty };
    }));
  };

  const removeFromCart = (productId: number) =>
    setCart((prev) => prev.filter((i) => i.product.id !== productId));

  const cartTotal = cart.reduce((s, i) => s + i.product.priceUsd * i.quantity, 0);
  const cartTotalBs = bcvRate ? cartTotal * bcvRate.rate : 0;
  const cartItemCount = cart.reduce((s, i) => s + i.quantity, 0);

  const handleRegisterSale = () => {
    if (cart.length === 0) return;
    createSaleMutation.mutate(
      { data: { note: note || undefined, items: cart.map((i) => ({ productId: i.product.id, quantity: i.quantity })) } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListSalesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          setCart([]); setNote("");
          toast({ title: "✓ Venta registrada exitosamente" });
        },
        onError: (err: Error) => toast({ title: err.message, variant: "destructive" }),
      }
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Nueva Venta</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Selecciona productos del catálogo — se agregarán a la misma factura
          </p>
        </div>
        {cartItemCount > 0 && (
          <Badge variant="default" className="text-sm px-3 py-1 gap-1.5">
            <ShoppingCart className="h-4 w-4" />
            {cartItemCount} {cartItemCount === 1 ? "artículo" : "artículos"}
          </Badge>
        )}
      </div>

      {/* ── Área principal: catálogo + carrito ── */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">

        {/* Catálogo — ocupa 3/5 */}
        <div className="lg:col-span-3">
          <Card className="flex flex-col h-[600px]">
            <CardHeader className="pb-3 border-b flex-shrink-0 space-y-2">
              <CardTitle className="text-base flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-primary" />
                Catálogo de Productos
              </CardTitle>
              <div className="flex items-center bg-muted rounded-md px-3 border">
                <Search className="h-4 w-4 text-muted-foreground mr-2 shrink-0" />
                <Input
                  placeholder="Buscar por nombre o categoría..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="border-0 bg-transparent focus-visible:ring-0 shadow-none px-0 h-9"
                />
              </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-auto p-3">
              {filteredProducts?.length === 0 ? (
                <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                  No hay productos disponibles con stock.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {filteredProducts?.map((product) => {
                    const inCart = cart.find((i) => i.product.id === product.id);
                    return (
                      <button
                        key={product.id}
                        className={`relative flex flex-col text-left p-3 border rounded-xl transition-all active:scale-[0.97] ${
                          inCart
                            ? "border-primary bg-primary/5 shadow-sm"
                            : "hover:border-primary/50 hover:bg-muted/40"
                        }`}
                        onClick={() => addToCart(product)}
                        data-testid={`btn-add-to-cart-${product.id}`}
                      >
                        {inCart && (
                          <div className="absolute top-2 right-2 bg-primary text-primary-foreground text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                            {inCart.quantity}
                          </div>
                        )}
                        <span className="font-medium text-sm line-clamp-2 mb-2 pr-5">{product.name}</span>
                        <div className="mt-auto">
                          <span className="text-primary font-bold">${product.priceUsd.toFixed(2)}</span>
                          <div className="text-xs text-muted-foreground mt-0.5">Stock: {product.stock}</div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Carrito / Factura — ocupa 2/5 */}
        <div className="lg:col-span-2">
          <Card className="flex flex-col h-[600px]">
            <CardHeader className="border-b bg-primary/5 flex-shrink-0 pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <ShoppingCart className="h-5 w-5 text-primary" />
                Factura Actual
                {cart.length > 0 && (
                  <Badge variant="secondary" className="ml-auto text-xs">
                    {cart.length} {cart.length === 1 ? "producto" : "productos"}
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>

            <CardContent className="flex-1 overflow-auto p-3 flex flex-col gap-2">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-3">
                  <ShoppingCart className="h-14 w-14 opacity-20" />
                  <div className="text-center">
                    <p className="text-sm font-medium">Carrito vacío</p>
                    <p className="text-xs opacity-70 mt-1">Haz clic en un producto para agregarlo</p>
                  </div>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.product.id} className="flex flex-col gap-1.5 p-3 border rounded-xl bg-background">
                    <div className="flex justify-between items-start gap-2">
                      <span className="font-medium text-sm leading-tight line-clamp-2 flex-1">{item.product.name}</span>
                      <span className="font-bold text-primary text-sm shrink-0">
                        ${(item.product.priceUsd * item.quantity).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1 bg-muted rounded-lg p-0.5">
                        <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md" onClick={() => updateQty(item.product.id, -1)}>
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="text-sm w-7 text-center font-semibold">{item.quantity}</span>
                        <Button variant="ghost" size="icon" className="h-7 w-7 rounded-md" onClick={() => updateQty(item.product.id, 1)}>
                          <Plus className="h-3 w-3" />
                        </Button>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground">${item.product.priceUsd.toFixed(2)}/u</span>
                        <Button
                          variant="ghost" size="icon"
                          className="h-7 w-7 text-destructive hover:bg-destructive/10 rounded-md"
                          onClick={() => removeFromCart(item.product.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </CardContent>

            <CardFooter className="flex-col border-t bg-muted/30 p-4 gap-3 flex-shrink-0">
              <Input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nota de venta (opcional)..."
                className="h-8 text-sm bg-background"
              />
              <div className="w-full space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Total USD</span>
                  <span className="font-bold text-xl">${cartTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Total Bs. {bcvRate ? `(@ ${bcvRate.rate})` : ""}</span>
                  <span className="font-medium">Bs. {cartTotalBs.toFixed(2)}</span>
                </div>
              </div>
              <Button
                className="w-full h-11 font-semibold gap-2"
                disabled={cart.length === 0 || createSaleMutation.isPending}
                onClick={handleRegisterSale}
                data-testid="btn-process-sale"
              >
                {createSaleMutation.isPending ? (
                  "Procesando..."
                ) : (
                  <><CheckCircle2 className="h-4 w-4" /> Procesar Venta</>
                )}
              </Button>
              {cart.length > 0 && (
                <button
                  onClick={() => setCart([])}
                  className="text-xs text-muted-foreground hover:text-destructive transition-colors w-full text-center"
                >
                  Limpiar carrito
                </button>
              )}
            </CardFooter>
          </Card>
        </div>
      </div>

      {/* ── Historial de ventas ── */}
      <div>
        <h2 className="text-xl font-bold tracking-tight mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5 text-muted-foreground" />
          Últimas Ventas
        </h2>

        <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
          {isLoadingSales ? (
            <div className="p-8 text-center text-muted-foreground">Cargando historial...</div>
          ) : (sales as Sale[] | undefined)?.length === 0 ? (
            <div className="p-10 text-center text-muted-foreground text-sm">
              No hay ventas registradas aún.
            </div>
          ) : (
            <div className="divide-y">
              {(sales as Sale[] | undefined)?.slice(0, 20).map((sale) => (
                <div key={sale.id} className="p-4 hover:bg-muted/30 transition-colors">
                  <div className="flex flex-wrap justify-between items-center gap-3">
                    <div>
                      <span className="font-semibold text-sm">
                        Factura #{sale.id.toString().padStart(5, "0")}
                      </span>
                      <span className="ml-2 text-xs text-muted-foreground">
                        {new Date(sale.createdAt).toLocaleString("es-VE")}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="text-right">
                        <div className="font-bold text-primary">${sale.totalUsd.toFixed(2)}</div>
                        <div className="text-xs text-muted-foreground">Bs. {sale.totalBs.toFixed(2)}</div>
                      </div>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button
                            variant="ghost" size="icon"
                            className="h-8 w-8 text-destructive hover:bg-destructive/10"
                            title="Cancelar venta"
                            disabled={cancelSaleMutation.isPending}
                          >
                            <XCircle className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>¿Cancelar esta venta?</AlertDialogTitle>
                            <AlertDialogDescription>
                              Se cancelará la Factura #{sale.id.toString().padStart(5, "0")} por{" "}
                              <strong>${sale.totalUsd.toFixed(2)}</strong>. El stock de los productos
                              incluidos será restaurado automáticamente.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Mantener venta</AlertDialogCancel>
                            <AlertDialogAction
                              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                              onClick={() => cancelSaleMutation.mutate(sale.id)}
                            >
                              Cancelar venta
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {sale.items.map((item, idx) => (
                      <span key={idx} className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-full">
                        {item.quantity}× {item.productName}
                      </span>
                    ))}
                    {sale.note && (
                      <span className="text-xs italic text-muted-foreground px-2 py-0.5">
                        Nota: {sale.note}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
