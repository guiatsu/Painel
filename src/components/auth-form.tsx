"use client";

import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase/client";
import { signInWithPassword } from "@/lib/auth-actions";

export function AuthForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setError("");

    try {
      const supabase = createClient();
      const { error: signInError } = await signInWithPassword(supabase, email, password);
      if (signInError) throw signInError;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível entrar. Verifique o e-mail e a senha.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main className="grid min-h-svh place-items-center bg-background px-4 py-8 text-foreground">
      <section className="w-full max-w-[420px] overflow-hidden rounded-[14px] border border-border bg-card">
        <div className="border-b border-border px-6 py-5">
          <div className="mb-5 grid size-9 place-items-center rounded-[9px] bg-primary text-xs font-bold text-primary-foreground">PS</div>
          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-primary-text">Painel de Serviços</p>
          <h1 className="mt-2 text-xl font-bold tracking-tight">Acesso ao seu lote</h1>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Use a conta compartilhada do app. Os talões ficam privados para essa conta.</p>
        </div>
        <form onSubmit={signIn} className="grid gap-4 p-6">
          <label htmlFor="auth-email" className="grid gap-1.5 text-xs font-medium">
            E-mail
            <Input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="voce@exemplo.com" className="h-10 rounded-[6px] border border-input bg-input shadow-none focus-visible:border-primary-text focus-visible:ring-2 focus-visible:ring-primary-text/60" />
          </label>
          <label htmlFor="auth-password" className="grid gap-1.5 text-xs font-medium">
            Senha
            <Input id="auth-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="h-10 rounded-[6px] border border-input bg-input shadow-none focus-visible:border-primary-text focus-visible:ring-2 focus-visible:ring-primary-text/60" />
          </label>
          {error && <p className="border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-primary-text" role="alert">{error}</p>}
          <Button type="submit" disabled={sending} className="h-11 rounded-[8px] bg-primary px-4 text-xs font-bold text-primary-foreground hover:bg-primary/90">{sending ? "Entrando…" : "Entrar"}</Button>
        </form>
        <p className="border-t border-border px-6 py-3 text-[10px] text-muted-foreground">Use apenas a conta compartilhada criada no Supabase. Não há cadastro público nesta tela.</p>
      </section>
    </main>
  );
}
