import { createServerFn } from "@tanstack/react-start";
import type { Department } from "@/data/career";

export type Me = {
  enabled: boolean;
  user: {
    id: string; email: string; nome: string | null; avatarUrl: string | null; isAdmin: boolean;
    departamentoSlug: string | null; cargoAtualId: string | null;
  } | null;
};

/** Estado do login. enabled=false quando o servidor ainda não tem DATABASE_URL/Google configurados (site abre sem login). */
export const getMe = createServerFn({ method: "GET" }).handler(async (): Promise<Me> => {
  const { dbConfigured } = await import("@/server/db");
  if (!dbConfigured()) return { enabled: false, user: null };
  const { currentUser } = await import("@/server/auth");
  return { enabled: true, user: await currentUser() };
});

export const logout = createServerFn({ method: "POST" }).handler(async () => {
  const { setResponseHeader } = await import("@tanstack/react-start/server");
  const { SESSION_COOKIE, clearCookie } = await import("@/server/auth");
  setResponseHeader("set-cookie", clearCookie(SESSION_COOKIE));
  return { ok: true };
});

/** Trilhas: do banco quando configurado; senão, do arquivo career.ts. */
export const getDepartments = createServerFn({ method: "GET" }).handler(async (): Promise<{ departments: Department[]; source: "db" | "static" }> => {
  const { loadCatalog } = await import("@/server/catalog");
  return loadCatalog();
});

/** Registra a abertura dos detalhes de um cargo (métrica Estrela-guia). */
export const trackRoleOpen = createServerFn({ method: "POST" })
  .inputValidator((d: { deptSlug: string; roleId: string }) => {
    if (typeof d?.deptSlug !== "string" || typeof d?.roleId !== "string" || d.deptSlug.length > 80 || d.roleId.length > 80) throw new Error("invalid");
    return d;
  })
  .handler(async ({ data }) => {
    const { dbConfigured, sql } = await import("@/server/db");
    if (!dbConfigured()) return { ok: false };
    const { currentUser } = await import("@/server/auth");
    const user = await currentUser();
    if (!user) return { ok: false };
    const { loadCatalog } = await import("@/server/catalog");
    const dept = (await loadCatalog()).departments.find((d) => d.slug === data.deptSlug);
    if (!dept?.roles.some((r) => r.id === data.roleId)) return { ok: false };
    await sql("insert into career_clicks (user_id, dept_slug, role_id) values ($1,$2,$3)", [user.id, data.deptSlug, data.roleId]);
    return { ok: true };
  });

/** "Meu cargo atual": o colaborador marca onde está na trilha. */
export const setMyRole = createServerFn({ method: "POST" })
  .inputValidator((d: { deptSlug: string; roleId: string }) => {
    if (typeof d?.deptSlug !== "string" || typeof d?.roleId !== "string" || d.deptSlug.length > 80 || d.roleId.length > 80) throw new Error("invalid");
    return d;
  })
  .handler(async ({ data }) => {
    const { dbConfigured, sql } = await import("@/server/db");
    if (!dbConfigured()) throw new Error("Login não configurado.");
    const { currentUser } = await import("@/server/auth");
    const user = await currentUser();
    if (!user) throw new Error("Faça login.");
    const { loadCatalog } = await import("@/server/catalog");
    const dept = (await loadCatalog()).departments.find((d) => d.slug === data.deptSlug);
    if (!dept?.roles.some((r) => r.id === data.roleId)) throw new Error("Cargo não encontrado.");
    await sql("update users set departamento_slug = $1, cargo_atual_id = $2 where id = $3", [data.deptSlug, data.roleId, user.id]);
    return { departamentoSlug: data.deptSlug, cargoAtualId: data.roleId };
  });

export type Metrics = {
  generatedAt: string;
  totalUsers: number;
  activeLast30: number;
  monthly: { month: string; viewers: number; opens: number }[];
  topRoles: { deptSlug: string; deptName: string; roleId: string; title: string; opens: number; viewers: number }[];
  byDept: { deptSlug: string; deptName: string; opens: number; viewers: number }[];
};

/** Painel da métrica Estrela-guia (só admin). */
export const getMetrics = createServerFn({ method: "GET" }).handler(async (): Promise<Metrics> => {
  const { requireAdmin } = await import("@/server/auth");
  await requireAdmin();
  const { sql } = await import("@/server/db");
  const { loadCatalog } = await import("@/server/catalog");
  const catalog = await loadCatalog();
  const [users, active, monthly, top, dept] = await Promise.all([
    sql<{ n: number }>("select count(*)::int as n from users"),
    sql<{ n: number }>("select count(distinct user_id)::int as n from career_clicks where created_at > now() - interval '30 days'"),
    sql<{ month: string; viewers: number; opens: number }>(
      "select to_char(month, 'YYYY-MM') as month, viewers::int, opens::int from monthly_active_viewers order by month desc limit 12"),
    sql<{ dept_slug: string; role_id: string; opens: number; viewers: number }>(
      `select dept_slug, role_id, count(*)::int as opens, count(distinct user_id)::int as viewers
       from career_clicks where created_at > now() - interval '30 days' group by 1,2 order by opens desc limit 15`),
    sql<{ dept_slug: string; opens: number; viewers: number }>(
      `select dept_slug, count(*)::int as opens, count(distinct user_id)::int as viewers
       from career_clicks where created_at > now() - interval '30 days' group by 1 order by opens desc`),
  ]);
  const name = (slug: string) => catalog.departments.find((d) => d.slug === slug)?.name ?? slug;
  const title = (slug: string, id: string) => catalog.departments.find((d) => d.slug === slug)?.roles.find((r) => r.id === id)?.title ?? id;
  return {
    generatedAt: new Date().toISOString(),
    totalUsers: users[0]?.n ?? 0,
    activeLast30: active[0]?.n ?? 0,
    monthly,
    topRoles: top.map((t) => ({ deptSlug: t.dept_slug, deptName: name(t.dept_slug), roleId: t.role_id, title: title(t.dept_slug, t.role_id), opens: t.opens, viewers: t.viewers })),
    byDept: dept.map((t) => ({ deptSlug: t.dept_slug, deptName: name(t.dept_slug), opens: t.opens, viewers: t.viewers })),
  };
});
