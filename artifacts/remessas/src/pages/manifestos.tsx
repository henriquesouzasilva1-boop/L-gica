import { useListManifestos } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Plus, Loader2, FileText, ArrowRightLeft, PackageCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { motion } from "framer-motion";
import { formatDate } from "@/lib/format";

function typeLabel(type: string) {
  return type === "transferencia" ? "Transferência" : "Recebimento";
}
function typeIcon(type: string) {
  return type === "transferencia"
    ? <ArrowRightLeft className="h-3.5 w-3.5 mr-1" />
    : <PackageCheck className="h-3.5 w-3.5 mr-1" />;
}
function typeColor(type: string) {
  return type === "transferencia"
    ? "bg-amber-50 text-amber-700 border-amber-200"
    : "bg-emerald-50 text-emerald-700 border-emerald-200";
}
function statusColor(status: string) {
  return status === "concluido"
    ? "bg-green-50 text-green-700 border-green-200"
    : "bg-blue-50 text-blue-700 border-blue-200";
}

export default function Manifestos() {
  const { data: manifestos, isLoading } = useListManifestos();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Manifestos</h1>
          <p className="text-muted-foreground mt-1">Transferências e recebimentos em lote</p>
        </div>
        <Link href="/manifestos/novo">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Novo Manifesto
          </Button>
        </Link>
      </div>

      <div className="bg-white rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Número</TableHead>
              <TableHead>Tipo</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead>Destino</TableHead>
              <TableHead className="text-center">Remessas</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Data</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-10">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
                </TableCell>
              </TableRow>
            ) : !manifestos?.length ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                  <FileText className="mx-auto h-10 w-10 mb-3 opacity-30" />
                  <p>Nenhum manifesto registrado ainda.</p>
                  <p className="text-sm mt-1">Crie o primeiro manifesto para transferir ou receber remessas em lote.</p>
                </TableCell>
              </TableRow>
            ) : (
              manifestos.map((m, i) => (
                <motion.tr
                  key={m.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="hover:bg-gray-50 transition-colors"
                >
                  <TableCell className="font-mono font-medium">
                    <Link href={`/manifestos/${m.id}`} className="text-primary hover:underline">
                      {m.number}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`flex items-center w-fit ${typeColor(m.type)}`}>
                      {typeIcon(m.type)}
                      {typeLabel(m.type)}
                    </Badge>
                  </TableCell>
                  <TableCell>{m.origin}</TableCell>
                  <TableCell>{m.destination}</TableCell>
                  <TableCell className="text-center">
                    <span className="font-semibold">{m.totalRemessas}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={statusColor(m.status)}>
                      {m.status === "concluido" ? "Concluído" : "Aberto"}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(m.createdAt)}</TableCell>
                </motion.tr>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
