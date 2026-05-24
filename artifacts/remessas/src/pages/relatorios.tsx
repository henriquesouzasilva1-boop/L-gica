import { useGetMovementsByType, useGetMovementsByLocation, useGetRemessasTimeline, useGetStatusBreakdown } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, TrendingUp, MapPin, ArrowRightLeft, PackageCheck, PackagePlus } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, Legend, CartesianGrid } from "recharts";
import { motion } from "framer-motion";

const TYPE_LABELS: Record<string, string> = {
  entrada: "Entrada",
  transferencia: "Transferência",
  recebimento: "Recebimento",
};

const TYPE_COLORS: Record<string, string> = {
  entrada: "#3b82f6",
  transferencia: "#f59e0b",
  recebimento: "#10b981",
};

const TYPE_ICONS: Record<string, React.ElementType> = {
  entrada: PackagePlus,
  transferencia: ArrowRightLeft,
  recebimento: PackageCheck,
};

const STATUS_LABELS: Record<string, string> = {
  em_estoque: "Em Estoque",
  em_transferencia: "Em Transferência",
  recebido: "Recebido",
  aguardando: "Aguardando",
};

function formatShortDate(dateStr: string) {
  const d = new Date(dateStr);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export default function Relatorios() {
  const { data: byType, isLoading: loadingType } = useGetMovementsByType();
  const { data: byLocation, isLoading: loadingLocation } = useGetMovementsByLocation();
  const { data: timeline, isLoading: loadingTimeline } = useGetRemessasTimeline();
  const { data: statusBreakdown, isLoading: loadingStatus } = useGetStatusBreakdown();

  const totalMovimentos = byType?.reduce((sum, r) => sum + r.count, 0) ?? 0;

  const locationSummary = byLocation?.reduce<Record<string, { entrada: number; transferencia: number; recebimento: number }>>((acc, r) => {
    if (!acc[r.location]) acc[r.location] = { entrada: 0, transferencia: 0, recebimento: 0 };
    acc[r.location][r.type as keyof typeof acc[string]] = r.count;
    return acc;
  }, {});

  const locationRows = Object.entries(locationSummary ?? {}).map(([location, counts]) => ({
    location,
    ...counts,
    total: counts.entrada + counts.transferencia + counts.recebimento,
  })).sort((a, b) => b.total - a.total);

  const timelineData = (timeline ?? []).slice(-14).map((t) => ({
    ...t,
    date: formatShortDate(t.date),
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Relatórios</h1>
        <p className="text-muted-foreground mt-1">Visão consolidada das movimentações de remessas</p>
      </div>

      {/* Cards de totais por tipo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {loadingType ? (
          <div className="col-span-3 flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          (["entrada", "transferencia", "recebimento"] as const).map((type, i) => {
            const row = byType?.find((r) => r.type === type);
            const count = row?.count ?? 0;
            const Icon = TYPE_ICONS[type];
            const pct = totalMovimentos > 0 ? Math.round((count / totalMovimentos) * 100) : 0;
            return (
              <motion.div
                key={type}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.08 }}
              >
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center justify-between mb-3">
                      <div
                        className="p-2 rounded-lg"
                        style={{ backgroundColor: TYPE_COLORS[type] + "20" }}
                      >
                        <Icon className="h-5 w-5" style={{ color: TYPE_COLORS[type] }} />
                      </div>
                      <span className="text-xs text-muted-foreground font-medium">{pct}% do total</span>
                    </div>
                    <p className="text-3xl font-bold text-gray-900">{count}</p>
                    <p className="text-sm text-muted-foreground mt-1">{TYPE_LABELS[type]}s registradas</p>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })
        )}
      </div>

      {/* Gráfico de linha — timeline */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Movimentos por Dia (últimos 14 dias)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingTimeline ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={timelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip
                  formatter={(value: number, name: string) => [value, TYPE_LABELS[name] ?? name]}
                />
                <Legend formatter={(name) => TYPE_LABELS[name] ?? name} />
                <Line type="monotone" dataKey="entradas" stroke={TYPE_COLORS.entrada} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="transferencias" stroke={TYPE_COLORS.transferencia} strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="recebimentos" stroke={TYPE_COLORS.recebimento} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Distribuição por status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Remessas por Status</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingStatus ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={statusBreakdown?.map((s) => ({ ...s, name: STATUS_LABELS[s.status] ?? s.status }))}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Remessas" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Movimentos por tipo — barras */}
        <Card>
          <CardHeader>
            <CardTitle>Total de Movimentos por Tipo</CardTitle>
          </CardHeader>
          <CardContent>
            {loadingType ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={byType?.map((r) => ({ ...r, name: TYPE_LABELS[r.type] ?? r.type }))}>
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="count" name="Quantidade" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Tabela por localização */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5 text-primary" />
            Movimentos por Localização
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loadingLocation ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : locationRows.length === 0 ? (
            <p className="text-center py-8 text-muted-foreground">Nenhum dado disponível.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2 pr-4 font-medium text-muted-foreground">Localização</th>
                    <th className="text-right py-2 px-3 font-medium text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><PackagePlus className="h-3.5 w-3.5 text-blue-500" />Entradas</span>
                    </th>
                    <th className="text-right py-2 px-3 font-medium text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><ArrowRightLeft className="h-3.5 w-3.5 text-amber-500" />Transferências</span>
                    </th>
                    <th className="text-right py-2 px-3 font-medium text-muted-foreground">
                      <span className="inline-flex items-center gap-1"><PackageCheck className="h-3.5 w-3.5 text-emerald-500" />Recebimentos</span>
                    </th>
                    <th className="text-right py-2 pl-3 font-medium text-muted-foreground">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {locationRows.map((row, i) => (
                    <motion.tr
                      key={row.location}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.04 }}
                      className="border-b last:border-0 hover:bg-gray-50"
                    >
                      <td className="py-3 pr-4 font-medium text-gray-900">{row.location}</td>
                      <td className="py-3 px-3 text-right">
                        {row.entrada > 0 ? (
                          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">{row.entrada}</Badge>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {row.transferencia > 0 ? (
                          <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">{row.transferencia}</Badge>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="py-3 px-3 text-right">
                        {row.recebimento > 0 ? (
                          <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200">{row.recebimento}</Badge>
                        ) : <span className="text-muted-foreground">—</span>}
                      </td>
                      <td className="py-3 pl-3 text-right font-semibold text-gray-900">{row.total}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
