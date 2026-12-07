import { useState } from "react";
import { 
  useListProducts, 
  useCreateProduct, 
  useUpdateProduct, 
  useDeleteProduct,
  useGetBcvRate,
  getListProductsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Plus, Search, Edit2, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Product } from "@workspace/api-client-react/src/generated/api.schemas";

export default function ProductosPage() {
  const { data: products, isLoading } = useListProducts();
  const { data: bcvRate } = useGetBcvRate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  const [search, setSearch] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const createMutation = useCreateProduct();
  const updateMutation = useUpdateProduct();
  const deleteMutation = useDeleteProduct();

  const rate = bcvRate?.rate ?? 0;

  const filteredProducts = products?.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  const handleCreate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    createMutation.mutate({
      data: {
        name: formData.get("name") as string,
        category: formData.get("category") as string,
        costUsd: Number(formData.get("costUsd")),
        priceUsd: Number(formData.get("priceUsd")),
        stock: Number(formData.get("stock")),
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        setIsAddOpen(false);
        toast({ title: "Producto creado exitosamente" });
      }
    });
  };

  const handleUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingProduct) return;
    
    const formData = new FormData(e.currentTarget);
    updateMutation.mutate({
      id: editingProduct.id,
      data: {
        name: formData.get("name") as string,
        category: formData.get("category") as string,
        costUsd: Number(formData.get("costUsd")),
        priceUsd: Number(formData.get("priceUsd")),
        stock: Number(formData.get("stock")),
      }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
        setEditingProduct(null);
        toast({ title: "Producto actualizado exitosamente" });
      }
    });
  };

  const handleDelete = (id: number) => {
    if (confirm("¿Está seguro de que desea eliminar este producto?")) {
      deleteMutation.mutate({ id }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListProductsQueryKey() });
          toast({ title: "Producto eliminado exitosamente" });
        }
      });
    }
  };

  const fmtUsd = (n: number) => `$${n.toFixed(2)}`;
  const fmtBs = (n: number) => rate > 0 ? `Bs. ${(n * rate).toFixed(2)}` : "—";

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Productos</h1>
        
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <Button data-testid="btn-add-product">
              <Plus className="h-4 w-4 mr-2" />
              Nuevo Producto
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Añadir Nuevo Producto</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre</Label>
                <Input id="name" name="name" required data-testid="input-product-name" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category">Categoría</Label>
                <Input id="category" name="category" required data-testid="input-product-category" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="costUsd">Costo (USD)</Label>
                  <Input id="costUsd" name="costUsd" type="number" step="0.01" min="0" required data-testid="input-product-cost" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="priceUsd">Precio (USD)</Label>
                  <Input id="priceUsd" name="priceUsd" type="number" step="0.01" min="0" required data-testid="input-product-price" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="stock">Stock Inicial</Label>
                <Input id="stock" name="stock" type="number" min="0" required data-testid="input-product-stock" />
              </div>
              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={createMutation.isPending} data-testid="btn-save-product">
                  {createMutation.isPending ? "Guardando..." : "Guardar Producto"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center px-3 border rounded-md bg-card">
        <Search className="h-4 w-4 text-muted-foreground mr-2" />
        <Input 
          placeholder="Buscar por nombre o categoría..." 
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="border-0 focus-visible:ring-0 shadow-none px-0"
          data-testid="input-search-products"
        />
      </div>

      <div className="border rounded-md bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nombre</TableHead>
              <TableHead>Categoría</TableHead>
              <TableHead className="text-right">Costo (USD)</TableHead>
              <TableHead className="text-right">Precio (USD)</TableHead>
              <TableHead className="text-right">Precio (Bs.)</TableHead>
              <TableHead className="text-right">Stock</TableHead>
              <TableHead className="w-[100px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  Cargando productos...
                </TableCell>
              </TableRow>
            ) : filteredProducts?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                  No se encontraron productos.
                </TableCell>
              </TableRow>
            ) : (
              filteredProducts?.map((product) => (
                <TableRow key={product.id} data-testid={`row-product-${product.id}`}>
                  <TableCell className="font-medium">{product.name}</TableCell>
                  <TableCell>{product.category}</TableCell>
                  <TableCell className="text-right text-muted-foreground">{fmtUsd(product.costUsd)}</TableCell>
                  <TableCell className="text-right font-medium">{fmtUsd(product.priceUsd)}</TableCell>
                  <TableCell className="text-right font-medium text-primary" data-testid={`text-price-bs-${product.id}`}>
                    {fmtBs(product.priceUsd)}
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    <span className={product.stock <= 5 ? "text-destructive" : ""}>
                      {product.stock}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8"
                        onClick={() => setEditingProduct(product)}
                        data-testid={`btn-edit-product-${product.id}`}
                      >
                        <Edit2 className="h-4 w-4 text-primary" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        className="h-8 w-8 text-destructive"
                        onClick={() => handleDelete(product.id)}
                        disabled={deleteMutation.isPending}
                        data-testid={`btn-delete-product-${product.id}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={!!editingProduct} onOpenChange={(open) => !open && setEditingProduct(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Producto</DialogTitle>
          </DialogHeader>
          {editingProduct && (
            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Nombre</Label>
                <Input id="edit-name" name="name" defaultValue={editingProduct.name} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-category">Categoría</Label>
                <Input id="edit-category" name="category" defaultValue={editingProduct.category} required />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-costUsd">Costo (USD)</Label>
                  <Input id="edit-costUsd" name="costUsd" type="number" step="0.01" min="0" defaultValue={editingProduct.costUsd} required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-priceUsd">Precio (USD)</Label>
                  <Input id="edit-priceUsd" name="priceUsd" type="number" step="0.01" min="0" defaultValue={editingProduct.priceUsd} required />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-stock">Stock Actual</Label>
                <Input id="edit-stock" name="stock" type="number" min="0" defaultValue={editingProduct.stock} required />
              </div>
              <div className="flex justify-end pt-4">
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? "Actualizando..." : "Actualizar Producto"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
