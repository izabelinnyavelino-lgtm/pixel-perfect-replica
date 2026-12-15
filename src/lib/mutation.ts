import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { msgErro } from "@/lib/labels";

/** Every write reports failures and refreshes all dependent lists and indicators. */
export function useGravar<T>(fn: (input: T) => Promise<unknown>, mensagem = "Alteração salva.") {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async () => {
      toast.success(mensagem);
      await qc.invalidateQueries();
    },
    onError: (e) => toast.error(msgErro(e)),
  });
}
export function verificar<T>(resultado: { data: T; error: { message: string } | null }): T {
  if (resultado.error) throw new Error(resultado.error.message);
  return resultado.data;
}
