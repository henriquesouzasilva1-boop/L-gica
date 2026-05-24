import { useState } from "react";
import { useListRemessas } from "@workspace/api-client-react";
import { Link } from "wouter";
import { Plus, Search, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatStatus, formatDate } from "@/lib/format";
import { motion } from "framer-motion";

export default function Remessas() {
  const { data: remessas, isLoading } = useListRemessas();
  const [search, setSearch] = useState("");

  const filtered = remessas?.filter(r => 
    r.code.toLowerCase().includes(search.toLowerCase()) || 
    r.description.toLowerCase().includes(search.toLowerCase()) ||
    r.currentLocation.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case "em_estoque": return "bg-blue-100 text-blue-800";
      case "em_transferencia": return "bg-amber-100 text-amber-800";
      case "recebido": return "bg-green-100 text-green-800";
      case "aguardando": return "bg-gray-100 text-gray-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Remessas</h1>
        <Link href="/remessas/nova">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            Nova Remessa
          </Button>
        </Link>
      </div>

      <div className="flex items-center space-x-2">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-500" />
          <Input
            type="search"
            placeholder="Buscar por código, descrição ou local..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Descrição</TableHead>
              <TableHead>Local Atual</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Atualizado Em</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10">
                  <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" />
                </TableCell>
              </TableRow>
            ) : filtered?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                  Nenhuma remessa encontrada.
                </TableCell>
              </TableRow>
            ) : (
              filtered?.map((remessa, i) => (
                <motion.tr 
                  key={remessa.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="group hover:bg-gray-50 transition-colors"
                >
                  <TableCell className="font-medium">
                    <Link href={`/remessas/${remessa.id}`} className="text-primary hover:underline">
                      {remessa.code}
                    </Link>
                  </TableCell>
                  <TableCell>{remessa.description}</TableCell>
                  <TableCell>{remessa.currentLocation}</TableCell>
                  <TableCell>
                    <Badge variant="secondary" className={getStatusColor(remessa.status)}>
                      {formatStatus(remessa.status)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatDate(remessa.updatedAt || remessa.createdAt)}
                  </TableCell>
                </motion.tr>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
