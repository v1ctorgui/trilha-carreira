import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";

/** Páginas de admin: o servidor também confere o perfil em cada chamada; aqui é só a tela. */
export function AdminGuard({ children }: { children: ReactNode }) {
  const { ready, user } = useAuth();
  if (!ready) return <div className="min-h-[50vh]" aria-busy="true" />;
  if (!user?.isAdmin)
    return (
      <main className="mx-auto max-w-xl px-6 py-24 text-center">
        <h1 className="text-3xl">Acesso restrito</h1>
        <p className="mt-3 text-muted-foreground">Esta área é só para administradores da Trilha de Carreira.</p>
      </main>
    );
  return <>{children}</>;
}
