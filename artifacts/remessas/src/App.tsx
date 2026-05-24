import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { Layout } from "@/components/layout";

import NotFound from "@/pages/not-found";
import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Remessas from "@/pages/remessas";
import RemessasNova from "@/pages/remessas-nova";
import RemessasDetalhe from "@/pages/remessas-detalhe";
import Usuarios from "@/pages/usuarios";
import UsuariosNovo from "@/pages/usuarios-novo";
import UsuariosDetalhe from "@/pages/usuarios-detalhe";
import Relatorios from "@/pages/relatorios";
import Manifestos from "@/pages/manifestos";
import ManifestosNovo from "@/pages/manifestos-novo";
import ManifestosDetalhe from "@/pages/manifestos-detalhe";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, adminOnly = false }: { component: React.ComponentType; adminOnly?: boolean }) {
  const { user, isLoading, isAuthenticated } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) return <Redirect to="/login" />;
  if (adminOnly && user?.role !== "admin") return <Redirect to="/dashboard" />;
  return <Layout><Component /></Layout>;
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;

  return (
    <Switch>
      <Route path="/">
        {isAuthenticated ? <Redirect to="/dashboard" /> : <Redirect to="/login" />}
      </Route>
      <Route path="/login" component={Login} />
      <Route path="/dashboard">{() => <ProtectedRoute component={Dashboard} />}</Route>
      <Route path="/remessas">{() => <ProtectedRoute component={Remessas} />}</Route>
      <Route path="/remessas/nova">{() => <ProtectedRoute component={RemessasNova} />}</Route>
      <Route path="/remessas/:id">{() => <ProtectedRoute component={RemessasDetalhe} />}</Route>
      <Route path="/manifestos">{() => <ProtectedRoute component={Manifestos} />}</Route>
      <Route path="/manifestos/novo">{() => <ProtectedRoute component={ManifestosNovo} />}</Route>
      <Route path="/manifestos/:id">{() => <ProtectedRoute component={ManifestosDetalhe} />}</Route>
      <Route path="/relatorios">{() => <ProtectedRoute component={Relatorios} adminOnly />}</Route>
      <Route path="/usuarios">{() => <ProtectedRoute component={Usuarios} adminOnly />}</Route>
      <Route path="/usuarios/novo">{() => <ProtectedRoute component={UsuariosNovo} adminOnly />}</Route>
      <Route path="/usuarios/:id">{() => <ProtectedRoute component={UsuariosDetalhe} adminOnly />}</Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
