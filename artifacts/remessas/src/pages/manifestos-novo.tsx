import { useState, useMemo } from "react";
import { useListRemessas, useCreateManifesto, getListManifestosQueryKey, getListRemessasQueryKey } from "@workspace/api-client-react";
import { useLocation, Link } from "wouter";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Loader2, ArrowRightLeft, PackageCheck, Search } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { formatStatus } from "@/lib/format";

const schema = z.object({
  type: z.enum(["transferencia", "recebimento"]),
  origin: z.string().min(1, "Origem obrigatória"),
  destination: z.string().min(1, "Destino obrigatório"),
  vehicle: z.string().optional(),
  driver: z.string().optional(),
  notes: z.string().optional(),
});

type FormValues = z.infer<typeof schema>;

const STATUS_COLOR: Record<string, string> = {
  em_estoque: "bg-blue-100 text-blue-800",
  em_transferencia: "bg-amber-100 text-amber-800",
  recebido: "bg-green-100 text-green-800",
  aguardando: "bg-gray-100 text-gray-800",
};

export default function ManifestosNovo() {
  const [, setLocation] = useLocation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [search, setSearch] = useState("");
  const { toast } = useToast();
  const createManifesto = useCreateManifesto();
  const queryClient = useQueryClient();
  const { data: allRemessas, isLoading: loadingRemessas } = useListRemessas();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { type: "transferencia", origin: "", destination: "", vehicle: "", driver: "", notes: "" },
  });

  const watchType = form.watch("type");

  const eligibleRemessas = useMemo(() => {
    if (!allRemessas) return [];
    const allowedStatuses = watchType === "transferencia"
      ? ["em_estoque", "aguardando"]
      : ["em_transferencia"];
    return allRemessas.filter((r) => allowedStatuses.includes(r.status));
  }, [allRemessas, watchType]);

  const filteredRemessas = useMemo(() =>
    eligibleRemessas.filter(
      (r) =>
        r.code.toLowerCase().includes(search.toLowerCase()) ||
        r.description.toLowerCase().includes(search.toLowerCase()) ||
        r.currentLocation.toLowerCase().includes(search.toLowerCase())
    ), [eligibleRemessas, search]);

  function toggleId(id: number) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function toggleAll() {
    if (selectedIds.size === filteredRemessas.length && filteredRemessas.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredRemessas.map((r) => r.id)));
    }
  }

  const onSubmit = async (data: FormValues) => {
    if (selectedIds.size === 0) {
      toast({ title: "Selecione ao menos uma remessa", variant: "destructive" });
      return;
    }
    try {
      setIsSubmitting(true);
      const result = await createManifesto.mutateAsync({
        data: { ...data, remessaIds: Array.from(selectedIds) },
      });
      queryClient.invalidateQueries({ queryKey: getListManifestosQueryKey() });
      queryClient.invalidateQueries({ queryKey: getListRemessasQueryKey() });
      toast({ title: "Manifesto criado", description: `Número ${result.number}` });
      setLocation(`/manifestos/${result.id}`);
    } catch {
      toast({ title: "Erro ao criar manifesto", variant: "destructive" });
      setIsSubmitting(false);
    }
  };

  const allChecked = filteredRemessas.length > 0 && selectedIds.size === filteredRemessas.length;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center space-x-4">
        <Link href="/manifestos">
          <Button variant="outline" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <h1 className="text-3xl font-bold tracking-tight text-gray-900">Novo Manifesto</h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Dados do Manifesto</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <FormField
                control={form.control}
                name="type"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tipo de Operação</FormLabel>
                    <div className="grid grid-cols-2 gap-3">
                      {(["transferencia", "recebimento"] as const).map((t) => {
                        const active = field.value === t;
                        return (
                          <button
                            key={t}
                            type="button"
                            onClick={() => { field.onChange(t); setSelectedIds(new Set()); }}
                            className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all text-left ${
                              active ? "border-primary bg-primary/5" : "border-gray-200 hover:border-gray-300"
                            }`}
                          >
                            {t === "transferencia"
                              ? <ArrowRightLeft className={`h-5 w-5 ${active ? "text-primary" : "text-gray-400"}`} />
                              : <PackageCheck className={`h-5 w-5 ${active ? "text-primary" : "text-gray-400"}`} />
                            }
                            <div>
                              <p className={`font-medium ${active ? "text-primary" : "text-gray-700"}`}>
                                {t === "transferencia" ? "Transferência" : "Recebimento"}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {t === "transferencia"
                                  ? "Remessas em estoque → destino"
                                  : "Confirmar chegada de remessas"}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="origin"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Origem</FormLabel>
                      <FormControl>
                        <Input placeholder="Local de saída" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="destination"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Destino</FormLabel>
                      <FormControl>
                        <Input placeholder="Local de chegada" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="vehicle"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Veículo (opcional)</FormLabel>
                      <FormControl>
                        <Input placeholder="Placa ou identificação" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="driver"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Motorista (opcional)</FormLabel>
                      <FormControl>
                        <Input placeholder="Nome do motorista" {...field} />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Observações (opcional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Informações adicionais..." rows={2} {...field} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <CardTitle>
                Selecionar Remessas
                {selectedIds.size > 0 && (
                  <Badge variant="secondary" className="ml-2 bg-primary/10 text-primary">
                    {selectedIds.size} selecionada{selectedIds.size > 1 ? "s" : ""}
                  </Badge>
                )}
              </CardTitle>
              <div className="relative w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Buscar remessas..."
                  className="pl-8 h-8 text-sm"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </CardHeader>
            <CardContent>
              {loadingRemessas ? (
                <div className="flex justify-center py-8"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
              ) : filteredRemessas.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p>Nenhuma remessa elegível para {watchType === "transferencia" ? "transferência" : "recebimento"}.</p>
                  <p className="text-sm mt-1">
                    {watchType === "transferencia"
                      ? "Remessas elegíveis: status Em Estoque ou Aguardando"
                      : "Remessas elegíveis: status Em Transferência"}
                  </p>
                </div>
              ) : (
                <div className="border rounded-md overflow-hidden">
                  <div className="flex items-center gap-3 px-4 py-2 bg-gray-50 border-b">
                    <Checkbox
                      checked={allChecked}
                      onCheckedChange={toggleAll}
                      id="select-all"
                    />
                    <label htmlFor="select-all" className="text-sm font-medium cursor-pointer select-none">
                      {allChecked ? "Desmarcar todas" : "Selecionar todas"} ({filteredRemessas.length})
                    </label>
                  </div>
                  <div className="divide-y max-h-72 overflow-y-auto">
                    {filteredRemessas.map((r) => (
                      <label
                        key={r.id}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
                      >
                        <Checkbox
                          checked={selectedIds.has(r.id)}
                          onCheckedChange={() => toggleId(r.id)}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-semibold text-sm text-primary">{r.code}</span>
                            <Badge variant="secondary" className={`text-xs ${STATUS_COLOR[r.status] ?? ""}`}>
                              {formatStatus(r.status)}
                            </Badge>
                          </div>
                          <p className="text-sm text-gray-600 truncate">{r.description}</p>
                          <p className="text-xs text-muted-foreground">{r.currentLocation}</p>
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setLocation("/manifestos")}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting || selectedIds.size === 0}>
              {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              Gerar Manifesto ({selectedIds.size})
            </Button>
          </div>
        </form>
      </Form>
    </div>
  );
}
