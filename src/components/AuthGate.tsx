import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

const DOMAIN = "programaleiloes.com";

/** Sem servidor configurado, deixa passar. Configurado, exige login Google da empresa. */
export function AuthGate({ children }: { children: ReactNode }) {
  const { ready, enabled, user, loginError, signIn } = useAuth();
  if (ready && (!enabled || user)) return <>{children}</>;
  if (!ready) return <div className="min-h-screen" aria-busy="true" />;

  return (
    <main className="speed-lines flex min-h-[80vh] items-center justify-center px-6">
      <div className="w-full max-w-md rounded-lg border border-border bg-card p-8 text-center">
        <p className="font-display text-sm tracking-widest text-primary">🏁 GRAND PRIX</p>
        <h1 className="mt-3 text-3xl">Trilha de Carreira</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Entre com sua conta Google da empresa (@{DOMAIN}) para ver as trilhas.
        </p>
        {loginError && (
          <p role="alert" className="mt-4 rounded-sm border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm">
            {loginError === "denied"
              ? `Esta conta não pertence à empresa. Use seu e-mail @${DOMAIN}.`
              : "Não foi possível entrar. Tente novamente."}
          </p>
        )}
        <Button onClick={signIn} className="mt-6 w-full">Entrar com Google</Button>
      </div>
    </main>
  );
}
