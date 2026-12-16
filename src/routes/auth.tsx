import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { lovable } from "@/integrations/lovable/index";
import { supabase } from "@/integrations/supabase/client";
import { msgErro } from "@/lib/labels";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Entrar | FACELL Gestão de Headcount" },
      { name: "description", content: "Acesso ao sistema de Gestão de Headcount do Grupo Facell." },
      { property: "og:title", content: "Entrar | FACELL Gestão de Headcount" },
      {
        property: "og:description",
        content: "Acesso ao sistema de Gestão de Headcount do Grupo Facell.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Auth,
});

function GoogleG() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="18"
      height="18"
      aria-hidden="true"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

function Auth() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [nome, setNome] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const [esqueci, setEsqueci] = useState(false);

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    setOcupado(false);
    if (error) {
      toast.error(
        error.message === "Invalid login credentials"
          ? "E-mail ou senha incorretos."
          : error.message === "Email not confirmed"
            ? "Confirme seu e-mail antes de entrar."
            : error.message,
      );
      return;
    }
    await navigate({ to: "/dashboard", replace: true });
  };

  const criar = async (e: FormEvent) => {
    e.preventDefault();
    if (senha.length < 8) {
      toast.error("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    setOcupado(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password: senha,
      options: { emailRedirectTo: window.location.origin, data: { nome } },
    });
    setOcupado(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) await navigate({ to: "/dashboard", replace: true });
    else setConfirmar(true);
  };

  const recuperar = async (e: FormEvent) => {
    e.preventDefault();
    setOcupado(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    setOcupado(false);
    if (error) toast.error(error.message);
    else {
      toast.success("Enviamos um link para redefinir a senha.");
      setEsqueci(false);
    }
  };

  const social = async (provedor: "google" | "lovable") => {
    try {
      const r = await lovable.auth.signInWithOAuth(provedor, {
        redirect_uri: window.location.origin,
      });
      if (r.error) {
        toast.error(msgErro(r.error));
        return;
      }
      if (r.redirected) return;
      await navigate({ to: "/dashboard", replace: true });
    } catch (err) {
      toast.error(msgErro(err));
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <p className="text-xl font-bold tracking-[0.2em]">FACELL</p>
        <div>
          <h1 className="text-4xl font-semibold leading-tight">Gestão de Headcount</h1>
          <p className="mt-4 max-w-md text-sidebar-foreground/75">
            Headcount orçado e ativo por regional, loja e cargo, com vagas, movimentações e cenários
            em um só lugar.
          </p>
        </div>
        <p className="text-xs text-sidebar-foreground/60">Grupo Facell · Uso interno</p>
      </div>
      <div className="flex items-center justify-center bg-background px-4 py-10">
        <div className="w-full max-w-sm">
          <p className="mb-6 text-lg font-bold tracking-[0.2em] text-primary lg:hidden">FACELL</p>
          {confirmar ? (
            <div className="rounded-lg border bg-card p-6">
              <h2 className="text-lg font-semibold">Confira seu e-mail</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Enviamos um link de confirmação para {email}. Depois de confirmar, volte aqui e
                entre com sua senha.
              </p>
              <Button className="mt-4 w-full" variant="outline" onClick={() => setConfirmar(false)}>
                Voltar para o login
              </Button>
            </div>
          ) : esqueci ? (
            <form onSubmit={recuperar} className="grid gap-4">
              <h2 className="text-xl font-semibold">Redefinir senha</h2>
              <div className="grid gap-1.5">
                <Label htmlFor="rec-email">E-mail</Label>
                <Input
                  id="rec-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={ocupado}>
                Enviar link
              </Button>
              <Button type="button" variant="ghost" onClick={() => setEsqueci(false)}>
                Voltar
              </Button>
            </form>
          ) : (
            <>
              <h2 className="text-xl font-semibold">Acesse o sistema</h2>
              <p className="mb-5 mt-1 text-sm text-muted-foreground">Use seu e-mail corporativo.</p>
              <Tabs defaultValue="entrar">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="entrar">Entrar</TabsTrigger>
                  <TabsTrigger value="criar">Criar conta</TabsTrigger>
                </TabsList>
                <TabsContent value="entrar">
                  <form onSubmit={entrar} className="mt-3 grid gap-4">
                    <div className="grid gap-1.5">
                      <Label htmlFor="email">E-mail</Label>
                      <Input
                        id="email"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor="senha">Senha</Label>
                      <Input
                        id="senha"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                      />
                    </div>
                    <Button type="submit" disabled={ocupado}>
                      Entrar
                    </Button>
                    <button
                      type="button"
                      className="text-left text-sm text-primary underline-offset-4 hover:underline"
                      onClick={() => setEsqueci(true)}
                    >
                      Esqueci minha senha
                    </button>
                  </form>
                </TabsContent>
                <TabsContent value="criar">
                  <form onSubmit={criar} className="mt-3 grid gap-4">
                    <div className="grid gap-1.5">
                      <Label htmlFor="nome">Nome completo</Label>
                      <Input
                        id="nome"
                        required
                        value={nome}
                        onChange={(e) => setNome(e.target.value)}
                      />
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor="email2">E-mail</Label>
                      <Input
                        id="email2"
                        type="email"
                        autoComplete="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                      />
                    </div>
                    <div className="grid gap-1.5">
                      <Label htmlFor="senha2">Senha</Label>
                      <Input
                        id="senha2"
                        type="password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={senha}
                        onChange={(e) => setSenha(e.target.value)}
                      />
                    </div>
                    <Button type="submit" disabled={ocupado}>
                      Criar conta
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      Novas contas ficam sem acesso aos dados até um administrador liberar o perfil.
                    </p>
                  </form>
                </TabsContent>
              </Tabs>
              <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" /> ou{" "}
                <span className="h-px flex-1 bg-border" />
              </div>
              <div className="grid gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-full gap-2.5 px-3 text-sm font-medium"
                  style={{ backgroundColor: "#FFFFFF", borderColor: "#747775", color: "#1F1F1F" }}
                  onClick={() => void social("google")}
                >
                  <GoogleG />
                  Continuar com Google
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="h-10 w-full gap-2.5"
                  onClick={() => void social("lovable")}
                >
                  <LovableMark className="size-[18px]" />
                  Continuar com Lovable
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
