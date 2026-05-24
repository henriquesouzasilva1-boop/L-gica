import { useGetDashboardSummary, useGetRecentActivity, useGetStatusBreakdown } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, Users, ArrowRightLeft, Calendar, Loader2 } from "lucide-react";
import { formatMovimentoType, formatDate, formatStatus } from "@/lib/format";
import { Link } from "wouter";

export default function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: activity, isLoading: isLoadingActivity } = useGetRecentActivity();
  const { data: statusData, isLoading: isLoadingStatus } = useGetStatusBreakdown();

  if (isLoadingSummary || isLoadingActivity || isLoadingStatus) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Dashboard</h1>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Remessas</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.totalRemessas || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Entradas Hoje</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.remessasHoje || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Em Transferência</CardTitle>
            <ArrowRightLeft className="h-4 w-4 text-amber-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.emTransferencia || 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Usuários Ativos</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{summary?.totalUsuarios || 0}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Atividade Recente</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-8">
              {activity?.map((act) => (
                <div key={act.id} className="flex items-center">
                  <div className="ml-4 space-y-1">
                    <p className="text-sm font-medium leading-none">
                      <Link href={`/remessas/${act.id}`} className="text-primary hover:underline">
                        {act.remessaCode}
                      </Link>
                      {" - "}
                      {formatMovimentoType(act.movimentoType)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {act.location} • Por {act.userName}
                    </p>
                  </div>
                  <div className="ml-auto font-medium text-xs text-muted-foreground">
                    {formatDate(act.createdAt)}
                  </div>
                </div>
              ))}
              {!activity?.length && (
                <p className="text-sm text-muted-foreground py-4 text-center">Nenhuma atividade recente.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Status das Remessas</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {statusData?.map((stat) => (
                <div key={stat.status} className="flex items-center">
                  <div className="flex-1 space-y-1">
                    <p className="text-sm font-medium leading-none">{formatStatus(stat.status)}</p>
                  </div>
                  <div className="font-medium">{stat.count}</div>
                </div>
              ))}
              {!statusData?.length && (
                <p className="text-sm text-muted-foreground py-4 text-center">Sem dados de status.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
