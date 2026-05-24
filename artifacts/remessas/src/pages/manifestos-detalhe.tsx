import { useGetManifesto, useConcluirManifesto, getGetManifestoQueryKey, getListManifestosQueryKey, getListRemessasQueryKey } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Loader2, Printer, CheckCircle2, ArrowRightLeft, PackageCheck, MapPin, Truck, User, FileText, Calendar } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { formatStatus, formatDate } from "@/lib/format";
import { motion } from "framer-motion";
import { useState } from "react";

const STATUS_COLOR: Record<string, string> = {
  em_estoque: "bg-blue-100 text-blue-800",
  em_transferencia: "bg-amber-100 text-amber-800",
  recebido: "bg-green-100 text-green-800",
  aguardando: "bg-gray-100 text-gray-800",
};

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <div className="flex items-start gap-2">
      <Icon className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-sm font-medium text-gray-900">{value}</p>
      </div>
    </div>
  );
}

export default function ManifestosDetalhe() {
  const { id } = useParams<{ id: string }>();
  const manifestoId = parseInt(id || "0", 10);
  const [isConcluindo, setIsConcluindo] = useState(false);

  const { data: manifesto, isLoading } = useGetManifesto(manifestoId, {
    query: { enabled: !!manifestoId, queryKey: getGetManifestoQueryKey(manifestoId) },
  });
  const concluir = useConcluirManifesto();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleConcluir = async () => {
    try {
      setIsConcluindo(true);
      await concluir.mutateAsync({ id: manifestoId });
      queryClient.invalidateQueries({ queryKey: getGetManifestoQueryKey(manifestoId) });
      queryClient.invalidateQueries({ queryKey: getListManifestosQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListRemessasQueryKey() });
      toast({ title: "Manifesto concluído", description: "Todas as remessas foram atualizadas." });
    } catch {
      toast({ title: "Erro ao concluir manifesto", variant: "destructive" });
    } finally {
      setIsConcluindo(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!manifesto) return <div>Manifesto não encontrado.</div>;

  const isTransferencia = manifesto.type === "transferencia";
  const isConcluido = manifesto.status === "concluido";

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center space-x-4">
          <Link href="/manifestos">
            <Button variant="outline" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 font-mono">{manifesto.number}</h1>
            <p className="text-muted-foreground text-sm">
              {isTransferencia ? "Manifesto de Transferência" : "Manifesto de Recebimento"}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()}>
            <Printer className="mr-2 h-4 w-4" />
            Imprimir
          </Button>
          {!isConcluido && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button>
                  <CheckCircle2 className="mr-2 h-4 w-4" />
                  Concluir Manifesto
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Concluir manifesto?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Isso irá marcar as {manifesto.totalRemessas} remessas como{" "}
                    <strong>{isTransferencia ? "Em Transferência" : "Recebido"}</strong> e o manifesto não poderá ser editado.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction onClick={handleConcluir} disabled={isConcluindo}>
                    {isConcluindo ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                    Confirmar
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      {/* Print header */}
      <div className="hidden print:block text-center border-b pb-4 mb-4">
        <div className="text-2xl font-black text-gray-900">LogStar — Gestão de Remessas</div>
        <div className="text-lg font-bold mt-1">
          {isTransferencia ? "MANIFESTO DE TRANSFERÊNCIA" : "MANIFESTO DE RECEBIMENTO"}
        </div>
        <div className="font-mono text-xl mt-1">{manifesto.number}</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Info card */}
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              {isTransferencia
                ? <ArrowRightLeft className="h-4 w-4 text-amber-500" />
                : <PackageCheck className="h-4 w-4 text-emerald-500" />}
              Informações
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={isConcluido ? "bg-green-50 text-green-700 border-green-200" : "bg-blue-50 text-blue-700 border-blue-200"}>
                {isConcluido ? "Concluído" : "Aberto"}
              </Badge>
              <Badge variant="outline" className={isTransferencia ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-emerald-50 text-emerald-700 border-emerald-200"}>
                {isTransferencia ? "Transferência" : "Recebimento"}
              </Badge>
            </div>
            <InfoRow icon={MapPin} label="Origem" value={manifesto.origin} />
            <InfoRow icon={MapPin} label="Destino" value={manifesto.destination} />
            <InfoRow icon={Truck} label="Veículo" value={manifesto.vehicle} />
            <InfoRow icon={User} label="Motorista" value={manifesto.driver} />
            <InfoRow icon={User} label="Responsável" value={manifesto.createdByName} />
            <InfoRow icon={Calendar} label="Data" value={formatDate(manifesto.createdAt)} />
            {manifesto.notes && <InfoRow icon={FileText} label="Observações" value={manifesto.notes} />}
          </CardContent>
        </Card>

        {/* Remessas table */}
        <Card className="col-span-2">
          <CardHeader>
            <CardTitle className="text-base">
              Remessas no Manifesto
              <Badge variant="secondary" className="ml-2">{manifesto.totalRemessas}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="border rounded-md overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="text-left py-2 px-3 font-medium text-muted-foreground">#</th>
                    <th className="text-left py-2 px-3 font-medium text-muted-foreground">Código</th>
                    <th className="text-left py-2 px-3 font-medium text-muted-foreground">Descrição</th>
                    <th className="text-left py-2 px-3 font-medium text-muted-foreground">Status</th>
                    <th className="text-left py-2 px-3 font-medium text-muted-foreground">Local</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {manifesto.remessas?.map((r, i) => (
                    <motion.tr
                      key={r.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.03 }}
                      className="hover:bg-gray-50 print:hover:bg-transparent"
                    >
                      <td className="py-2.5 px-3 text-muted-foreground">{i + 1}</td>
                      <td className="py-2.5 px-3 font-mono font-semibold">
                        <Link href={`/remessas/${r.id}`} className="text-primary hover:underline print:no-underline print:text-gray-900">
                          {r.code}
                        </Link>
                      </td>
                      <td className="py-2.5 px-3 text-gray-700 max-w-xs truncate">{r.description}</td>
                      <td className="py-2.5 px-3">
                        <Badge variant="secondary" className={`text-xs ${STATUS_COLOR[r.status] ?? ""}`}>
                          {formatStatus(r.status)}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3 text-gray-600">{r.currentLocation}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Print signature area */}
            <div className="hidden print:grid print:grid-cols-2 gap-8 mt-12 pt-6 border-t text-center text-sm text-gray-600">
              <div>
                <div className="border-t border-gray-400 pt-2 mt-10">Responsável pela expedição</div>
              </div>
              <div>
                <div className="border-t border-gray-400 pt-2 mt-10">Responsável pelo recebimento</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
