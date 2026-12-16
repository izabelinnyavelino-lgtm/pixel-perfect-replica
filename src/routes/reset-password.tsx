import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Redefinir senha | FACELL Gestão de Headcount" },
      { name: "description", content: "Defina uma nova senha de acesso." },
      { property: "og:title", content: "Redefinir senha | FACELL Gestão de Headcount" },
      { property: "og:description", content: "Defina uma nova senha de acesso." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Reset,
});

function Reset() {
  const navigate = useNavigate();
  const [senha, setSenha] = useState("");
  const [pronto, setPronto] = useState(false);
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const recuperacao = window.location.hash.includes("type=recovery");
    void supabase.auth
      .getSession()
      .then(({ data }) => setPronto(recuperacao || Boolean(data.session)));
  }, []);

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (senha.length < 8) {
      toast.error("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    setOcupado(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setOcupado(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Senha alterada.");
    await navigate({ to: "/dashboard", replace: true });
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <form onSubmit={salvar} className="grid w-full max-w-sm gap-4 rounded-lg border bg-card p-6">
        <p className="text-sm font-bold tracking-[0.2em] text-primary">FACELL</p>
        <h1 className="text-xl font-semibold">Nova senha</h1>
        {pronto ? (
          <>
            <div className="grid gap-1.5">
              <Label htmlFor="nova">Nova senha</Label>
              <Input
                id="nova"
                type="password"
                autoComplete="new-password"
                minLength={8}
                required
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={ocupado}>
              Salvar senha
            </Button>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">
            Abra esta página pelo link enviado ao seu e-mail para definir a nova senha.
          </p>
        )}
      </form>
    </div>
  );
}
