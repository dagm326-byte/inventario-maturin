import { useState } from "react";
import { Link, useLocation } from "wouter";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Settings,
  Menu,
  Download,
  Sun,
  Moon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { usePWAInstall } from "@/hooks/use-pwa-install";
import { useTheme } from "@/context/theme-context";

interface AppLayoutProps {
  children: React.ReactNode;
}

const navigation = [
  { name: "Resumen", href: "/", icon: LayoutDashboard },
  { name: "Productos", href: "/productos", icon: Package },
  { name: "Ventas", href: "/ventas", icon: ShoppingCart },
  { name: "Configuración", href: "/configuracion", icon: Settings },
];

function NavItems({ location, onNavigate }: { location: string; onNavigate?: () => void }) {
  return (
    <nav className="grid items-start px-4 text-sm font-medium gap-1">
      {navigation.map((item) => {
        const Icon = item.icon;
        const isActive =
          location === item.href ||
          (item.href !== "/" && location.startsWith(item.href));
        return (
          <Link
            key={item.name}
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-all hover:text-primary ${
              isActive
                ? "bg-primary/10 text-primary font-semibold"
                : "text-muted-foreground hover:bg-muted"
            }`}
            data-testid={`nav-${item.name.toLowerCase()}`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {item.name}
          </Link>
        );
      })}
    </nav>
  );
}

function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggle } = useTheme();
  return (
    <Button
      variant="ghost"
      size="icon"
      className={`h-9 w-9 ${className}`}
      onClick={toggle}
      title={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
    >
      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </Button>
  );
}

export function AppLayout({ children }: AppLayoutProps) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { canInstall, install } = usePWAInstall();

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* ── Desktop sidebar — fija, nunca hace scroll ── */}
      <aside className="hidden md:flex md:w-64 md:flex-col border-r bg-card h-screen flex-shrink-0">
        <div className="flex h-14 items-center border-b px-5 gap-2 flex-shrink-0">
          <Link href="/" className="flex items-center gap-2 font-semibold flex-1 min-w-0">
            <Package className="h-5 w-5 text-primary shrink-0" />
            <span className="text-lg tracking-tight text-primary truncate">Inventario Pro</span>
          </Link>
          <ThemeToggle />
        </div>

        <div className="flex-1 overflow-y-auto py-4">
          <NavItems location={location} />
        </div>

        {canInstall && (
          <div className="border-t p-4 flex-shrink-0">
            <Button variant="outline" size="sm" className="w-full gap-2" onClick={install}>
              <Download className="h-4 w-4" />
              Instalar como App
            </Button>
          </div>
        )}
      </aside>

      {/* ── Main area ── */}
      <div className="flex flex-1 flex-col min-w-0 h-screen">
        {/* Mobile header */}
        <header className="flex h-14 items-center gap-3 border-b bg-card px-4 md:hidden flex-shrink-0">
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9"
              onClick={() => setMobileOpen(true)}
            >
              <Menu className="h-5 w-5" />
              <span className="sr-only">Abrir menú</span>
            </Button>
            <SheetContent side="left" className="w-64 p-0">
              <SheetTitle className="sr-only">Menú de navegación</SheetTitle>
              <div className="flex h-14 items-center border-b px-6">
                <Link
                  href="/"
                  className="flex items-center gap-2 font-semibold"
                  onClick={() => setMobileOpen(false)}
                >
                  <Package className="h-5 w-5 text-primary" />
                  <span className="text-lg tracking-tight text-primary">Inventario Pro</span>
                </Link>
              </div>
              <div className="py-4">
                <NavItems location={location} onNavigate={() => setMobileOpen(false)} />
              </div>
              {canInstall && (
                <div className="border-t p-4">
                  <Button variant="outline" size="sm" className="w-full gap-2" onClick={install}>
                    <Download className="h-4 w-4" />
                    Instalar como App
                  </Button>
                </div>
              )}
            </SheetContent>
          </Sheet>

          <Link href="/" className="flex items-center gap-2 font-semibold flex-1 min-w-0">
            <Package className="h-5 w-5 text-primary shrink-0" />
            <span className="text-lg tracking-tight text-primary">Inventario Pro</span>
          </Link>

          <ThemeToggle />
        </header>

        {/* Contenido — solo esta zona hace scroll */}
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
