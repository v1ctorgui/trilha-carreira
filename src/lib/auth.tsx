import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getMe, logout, setMyRole as saveMyRole, type Me } from "@/lib/api";

type AuthState = {
  /** false até o navegador consultar o servidor (evita piscar a tela de login). */
  ready: boolean;
  /** false quando o servidor ainda não está configurado: o site abre sem login. */
  enabled: boolean;
  user: Me["user"];
  /** Motivo da última tentativa de login que falhou ("denied" = e-mail fora da empresa). */
  loginError: string | null;
  signIn: () => void;
  signOut: () => Promise<void>;
  /** "Meu cargo atual": grava no perfil e atualiza a tela. */
  setMyRole: (deptSlug: string, roleId: string) => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [me, setMe] = useState<Me | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const err = params.get("login_error");
    if (err) {
      setLoginError(err);
      params.delete("login_error");
      const qs = params.toString();
      window.history.replaceState(null, "", window.location.pathname + (qs ? `?${qs}` : ""));
    }
    getMe().then(setMe).catch(() => setMe({ enabled: false, user: null }));
  }, []);

  const value: AuthState = {
    ready: me !== null,
    enabled: me?.enabled ?? false,
    user: me?.user ?? null,
    loginError,
    signIn: () => { window.location.href = "/api/auth/google"; },
    signOut: async () => {
      await logout();
      setMe((m) => (m ? { ...m, user: null } : m));
    },
    setMyRole: async (deptSlug, roleId) => {
      const saved = await saveMyRole({ data: { deptSlug, roleId } });
      setMe((m) => (m?.user ? { ...m, user: { ...m.user, ...saved } } : m));
    },
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth deve ser usado dentro de <AuthProvider>");
  return ctx;
}
