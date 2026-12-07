import { useState, useEffect } from "react";
import {
  useGetBcvRate,
  useUpdateBcvRate,
  getGetBcvRateQueryKey,
  getGetDashboardQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { DollarSign, Save, RefreshCw } from "lucide-react";

export default function ConfiguracionPage() {
  const { data: bcvRate, isLoading } = useGetBcvRate();
  const updateMutation = useUpdateBcvRate();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const [rateInput, setRateInput] = useState("");
  const [isFetching, setIsFetching] = useState(false);

  useEffect(() => {
    if (bcvRate?.rate && !rateInput) {
      setRateInput(String(bcvRate.rate));
    }
  }, [bcvRate]);

  const handleFetchBcv = async () => {
    setIsFetching(true);
    try {
      const res = await fetch("https://ve.dolarapi.com/v1/dolares/oficial");
      if (!res.ok) throw new Error("Error al consultar la API");
      const json = await res.json();
      const rate = json?.promedio;
      if (!rate || isNaN(Number(rate))) throw new Error("Respuesta inválida");
      const rounded = Number(Number(rate).toFixed(2));
      setRateInput(String(rounded));
      toast({
        title: `Tasa BCV obtenida: Bs. ${rounded}`,
        description: `Fecha: ${json.fechaActualizacion?.slice(0, 10) ?? ""}`,
      });
    } catch {
      toast({
        title: "No se pudo obtener la tasa BCV",
        description: "Verifique su conexión e intente de nuevo.",
        variant: "destructive",
      });
    } finally {
      setIsFetching(false);
    }
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    const newRate = Number(rateInput);

    if (isNaN(newRate) || newRate <= 0) {
      toast({ title: "Tasa inválida", variant: "destructive" });
      return;
    }

    updateMutation.mutate(
      { data: { rate: newRate } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetBcvRateQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
          toast({ title: "Tasa BCV actualizada exitosamente" });
        },
      }
    );
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tight">Configuración</h1>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="h-5 w-5 text-primary" />
            Tasa de Cambio BCV
          </CardTitle>
          <CardDescription>
            Establece la tasa de cambio oficial para conversiones automáticas en toda la aplicación.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-32" />
            </div>
          ) : (
            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="bcv-rate">1 USD equivale a (Bs.)</Label>
                <div className="flex items-center gap-2">
                  <Input
                    id="bcv-rate"
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={rateInput}
                    onChange={(e) => setRateInput(e.target.value)}
                    placeholder="Ej: 46.50"
                    className="max-w-xs text-lg font-medium"
                    data-testid="input-bcv-rate"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleFetchBcv}
                    disabled={isFetching}
                    data-testid="btn-fetch-bcv-rate"
                  >
                    <RefreshCw className={`h-4 w-4 mr-2 ${isFetching ? "animate-spin" : ""}`} />
                    {isFetching ? "Consultando..." : "Obtener del BCV"}
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Usa el botón para obtener la tasa oficial automáticamente desde el BCV.
                </p>
              </div>

              <div className="flex items-center gap-4">
                <Button
                  type="submit"
                  disabled={updateMutation.isPending || !rateInput}
                  data-testid="btn-save-bcv-rate"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {updateMutation.isPending ? "Guardando..." : "Guardar Tasa"}
                </Button>
                {bcvRate && (
                  <p className="text-xs text-muted-foreground">
                    Última actualización: {new Date(bcvRate.updatedAt).toLocaleString("es-VE")}
                  </p>
                )}
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
