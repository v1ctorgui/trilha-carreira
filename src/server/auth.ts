import { SignJWT, jwtVerify, decodeJwt } from "jose";
import { env, sql } from "@/server/db";

export const SESSION_COOKIE = "trilha_session";
export const STATE_COOKIE = "trilha_oauth_state";
const SESSION_SECONDS = 60 * 60 * 24 * 7;

export type SessionUser = {
  id: string; email: string; nome: string | null; avatarUrl: string | null; isAdmin: boolean;
  /** "Meu cargo atual": departamento e cargo marcados pelo colaborador. */
  departamentoSlug: string | null; cargoAtualId: string | null;
};

const key = () => new TextEncoder().encode(env("SESSION_SECRET"));
export const redirectUri = () => `${env("APP_URL").replace(/\/$/, "")}/api/auth/callback`;

export function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  (header ?? "").split(";").forEach((part) => {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

export function cookie(name: string, value: string, maxAge: number) {
  const secure = env("APP_URL").startsWith("https://") ? "; Secure" : "";
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`;
}
export const sessionCookie = (token: string) => cookie(SESSION_COOKIE, token, SESSION_SECONDS);
export const clearCookie = (name: string) => cookie(name, "", 0);

export const signSession = (userId: string) =>
  new SignJWT({}).setProtectedHeader({ alg: "HS256" }).setSubject(userId).setIssuedAt().setExpirationTime(`${SESSION_SECONDS}s`).sign(key());

/** Lê o cookie de sessão e devolve o usuário (ou null). Dados sempre revalidados no banco. */
export async function userFromRequest(request: Request): Promise<SessionUser | null> {
  const token = parseCookies(request.headers.get("cookie"))[SESSION_COOKIE];
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    const rows = await sql<{ id: string; email: string; nome: string | null; avatar_url: string | null; is_admin: boolean; departamento_slug: string | null; cargo_atual_id: string | null }>(
      "select id, email, nome, avatar_url, is_admin, departamento_slug, cargo_atual_id from users where id = $1", [payload.sub]);
    const u = rows[0];
    return u
      ? { id: u.id, email: u.email, nome: u.nome, avatarUrl: u.avatar_url, isAdmin: u.is_admin, departamentoSlug: u.departamento_slug, cargoAtualId: u.cargo_atual_id }
      : null;
  } catch {
    return null;
  }
}

/** Usuário logado da requisição atual (ou null). Só pode ser chamado dentro de server functions. */
export async function currentUser(): Promise<SessionUser | null> {
  const { getRequest } = await import("@tanstack/react-start/server");
  return userFromRequest(getRequest());
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await currentUser();
  if (!user?.isAdmin) throw new Error("Acesso restrito a administradores.");
  return user;
}

export async function domainAllowed(email: string): Promise<boolean> {
  const domain = email.split("@")[1]?.toLowerCase();
  if (!domain) return false;
  return (await sql("select 1 from allowed_domains where domain = $1", [domain])).length > 0;
}

/** Troca o code do Google por dados do usuário, valida domínio e e-mail verificado, e cria/atualiza o usuário. */
export async function finishGoogleLogin(code: string): Promise<{ ok: true; userId: string } | { ok: false; reason: "denied" | "failed" }> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code, client_id: env("GOOGLE_CLIENT_ID"), client_secret: env("GOOGLE_CLIENT_SECRET"),
      redirect_uri: redirectUri(), grant_type: "authorization_code",
    }),
  });
  if (!res.ok) return { ok: false, reason: "failed" };
  const { id_token } = (await res.json()) as { id_token?: string };
  if (!id_token) return { ok: false, reason: "failed" };

  // O id_token vem direto do endpoint do Google por TLS, com o nosso client_secret: não precisa de verificação de assinatura.
  const c = decodeJwt(id_token) as { sub?: string; email?: string; email_verified?: boolean; name?: string; picture?: string; aud?: string };
  if (c.aud !== env("GOOGLE_CLIENT_ID") || !c.sub || !c.email) return { ok: false, reason: "failed" };
  const email = c.email.toLowerCase();
  if (!c.email_verified || !(await domainAllowed(email))) return { ok: false, reason: "denied" };

  const rows = await sql<{ id: string }>(
    `insert into users (google_sub, email, nome, avatar_url) values ($1,$2,$3,$4)
     on conflict (google_sub) do update set email = excluded.email, nome = excluded.nome, avatar_url = excluded.avatar_url, last_login_at = now()
     returning id`, [c.sub, email, c.name ?? null, c.picture ?? null]);
  return { ok: true, userId: rows[0]!.id };
}
