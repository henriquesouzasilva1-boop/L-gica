import { useState } from "react";
import { useGetRemessa, useCreateMovimento, getGetRemessaQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowLeft, Loader2, MapPin, Clock, FileText } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { formatStatus, formatMovimentoType, formatDate } from "@/lib/format";

const movimentoSchema = z.object({
  type: z.enum(["entrada", "transferencia", "recebimento"]),
  location: z.string().min(1, "Localização obrigatória"),
  notes: z.string().optional(),
});

type MovimentoForm = z.infer<typeof movimentoSchema>;

export default function RemessasDetalhe() {
  const { id } = useParams<{ id: string }>();
  const remessaId = parseInt(id || "0", 10);
  
  const { data: remessa, isLoading } = useGetRemessa(remessaId, { 
    query: { enabled: !!remessaId, queryKey: getGetRemessaQueryKey(remessaId) } 
  });
  
  const createMovimento = useCreateMovimento();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<MovimentoForm>({
    resolver: zodResolver(movimentoSchema),
    defaultValues: {
      type: "transferencia",
      location: "",
      notes: "",
    },
  });

  const onSubmitMovimento = async (data: MovimentoForm) => {
    try {
      setIsSubmitting(true);
      await createMovimento.mutateAsync({ id: remessaId, data });
      queryClient.invalidateQueries({ queryKey: getGetRemessaQueryKey(remessaId) });
      queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      toast({
        title: "Movimento registrado",
        description: "O histórico foi atualizado com sucesso.",
      });
      setIsDialogOpen(false);
      form.reset();
    } catch (error) {
      toast({
        title: "Erro ao registrar movimento",
        description: "Verifique os dados e tente novamente.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!remessa) {
    return <div>Remessa não encontrada.</div>;
  }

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
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Link href="/remessas">
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-gray-900">{remessa.code}</h1>
            <p className="text-muted-foreground">{remessa.description}</p>
          </div>
        </div>
        <Badge variant="secondary" className={`text-lg px-3 py-1 ${getStatusColor(remessa.status)}`}>
          {formatStatus(remessa.status)}
        </Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Detalhes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <span className="text-sm font-medium text-muted-foreground">Local Atual</span>
                <p className="font-medium flex items-center mt-1">
                  <MapPin className="h-4 w-4 mr-2 text-primary" />
                  {remessa.currentLocation}
                </p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Criado em</span>
                <p className="font-medium flex items-center mt-1">
                  <Clock className="h-4 w-4 mr-2 text-primary" />
                  {formatDate(remessa.createdAt)}
                </p>
              </div>
              <div>
                <span className="text-sm font-medium text-muted-foreground">Registrado por</span>
                <p className="font-medium flex items-center mt-1">
                  <FileText className="h-4 w-4 mr-2 text-primary" />
                  {remessa.createdByName || 'Sistema'}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg">Histórico de Movimentos</CardTitle>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="sm">Registrar Movimento</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Novo Movimento</DialogTitle>
                  </DialogHeader>
                  <Form {...form}>
                    <form onSubmit={form.handleSubmit(onSubmitMovimento)} className="space-y-4 pt-4">
                      <FormField
                        control={form.control}
                        name="type"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tipo</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Selecione o tipo" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="entrada">Entrada</SelectItem>
                                <SelectItem value="transferencia">Transferência</SelectItem>
                                <SelectItem value="recebimento">Recebimento</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="location"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Localização</FormLabel>
                            <FormControl>
                              <Input placeholder="Armazém, Docas, Destino..." {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="notes"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Observações (Opcional)</FormLabel>
                            <FormControl>
                              <Input placeholder="Detalhes adicionais" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <div className="flex justify-end space-x-2 pt-4">
                        <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                        <Button type="submit" disabled={isSubmitting}>
                          {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                          Salvar
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </CardHeader>
            <CardContent>
              <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:ml-6 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-gray-200 before:to-transparent">
                {remessa.movimentos?.map((mov) => (
                  <div key={mov.id} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full border-2 border-white bg-white shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 z-10">
                      <div className="w-3 h-3 bg-primary rounded-full"></div>
                    </div>
                    <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-md border bg-white shadow-sm">
                      <div className="flex items-center justify-between space-x-2 mb-1">
                        <div className="font-bold text-gray-900">{formatMovimentoType(mov.type)}</div>
                        <time className="text-xs text-muted-foreground font-medium">{formatDate(mov.createdAt)}</time>
                      </div>
                      <div className="text-sm text-gray-700">
                        <span className="font-medium text-gray-900">{mov.location}</span>
                        {mov.notes && <p className="mt-1 text-gray-600">{mov.notes}</p>}
                        <p className="mt-2 text-xs text-muted-foreground border-t pt-2">Por {mov.userName || 'Sistema'}</p>
                      </div>
                    </div>
                  </div>
                ))}
                {(!remessa.movimentos || remessa.movimentos.length === 0) && (
                  <div className="text-center py-8 text-muted-foreground relative z-10 bg-white">
                    Nenhum movimento registrado.
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
