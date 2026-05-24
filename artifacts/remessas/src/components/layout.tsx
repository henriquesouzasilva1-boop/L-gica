import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, Users, LogOut, Loader2, Star, Package, BarChart2, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout, isLoading } = useAuth();
  const [location] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <>{children}</>;
  }

  const navItems: { href: string; label: string; icon: React.ElementType; adminOnly?: boolean }[] = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/remessas", label: "Remessas", icon: Package },
    { href: "/manifestos", label: "Manifestos", icon: FileText },
  ];

  if (user.role === "admin") {
    navItems.push({ href: "/relatorios", label: "Relatórios", icon: BarChart2, adminOnly: true });
    navItems.push({ href: "/usuarios", label: "Usuários", icon: Users, adminOnly: true });
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="w-64 bg-white border-r flex flex-col hidden md:flex">
        <div className="h-16 flex items-center px-6 border-b gap-2">
          <div className="bg-primary/10 p-1.5 rounded-md flex items-center gap-1">
            <Star className="h-4 w-4 text-primary fill-primary" />
            <span className="text-sm font-black tracking-tight text-primary">LogStar</span>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const active = item.href === "/remessas"
              ? location.startsWith("/remessas")
              : item.href === "/manifestos"
              ? location.startsWith("/manifestos")
              : location.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                <item.icon className="h-5 w-5 mr-3 flex-shrink-0" />
                <span>{item.label}</span>
                {item.adminOnly && (
                  <span className={`ml-auto text-[10px] px-1.5 py-0.5 rounded font-semibold ${active ? "bg-white/20 text-white" : "bg-amber-100 text-amber-700"}`}>
                    Admin
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="p-4 border-t">
          <div className="flex items-center mb-4">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{user.name}</p>
              <p className="text-xs text-gray-500 truncate">
                {user.role === "admin" ? "Administrador" : "Operador"}
              </p>
            </div>
          </div>
          <Button variant="outline" className="w-full" onClick={() => logout()}>
            <LogOut className="h-4 w-4 mr-2" />
            Sair
          </Button>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <div className="p-8">{children}</div>
      </main>
    </div>
  );
}
