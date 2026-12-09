import { createServerFn } from "@tanstack/react-start";
import type { RoleInput } from "@/lib/role-validation";

const asInput = (d: { deptSlug: string; role: RoleInput; isNew: boolean }) => {
  if (typeof d?.deptSlug !== "string" || typeof d?.role !== "object" || d.role === null) throw new Error("invalid");
  return d;
};

/** Cria ou atualiza um cargo (só admin). Valida tudo no servidor. */
export const adminSaveRole = createServerFn({ method: "POST" })
  .inputValidator(asInput)
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/server/auth");
    await requireAdmin();
    const { loadCatalog, clearCatalogCache } = await import("@/server/catalog");
    const { validateRole } = await import("@/lib/role-validation");
    const { sql } = await import("@/server/db");

    const catalog = await loadCatalog();
    if (catalog.source !== "db") throw new Error("As trilhas ainda não estão no banco. Rode o seed (npm run db:apply).");
    const dept = catalog.departments.find((d) => d.slug === data.deptSlug);
    if (!dept) throw new Error("Departamento não encontrado.");
    const existing = data.isNew ? null : dept.roles.find((r) => r.id === data.role.id) ?? null;
    if (!data.isNew && !existing) throw new Error("Cargo não encontrado.");

    const result = validateRole(data.role, dept, existing);
    if (!result.ok) throw new Error(result.error);
    const r = result.role;
    await sql(
      `insert into roles (dept_slug,id,title,sector,stage,level,level_name,level_index,level_total,x,y,description,skills,next_ids,lateral_ids)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)
       on conflict (dept_slug,id) do update set title=excluded.title, sector=excluded.sector, stage=excluded.stage, level=excluded.level,
         level_name=excluded.level_name, level_index=excluded.level_index, level_total=excluded.level_total, x=excluded.x, y=excluded.y,
         description=excluded.description, skills=excluded.skills, next_ids=excluded.next_ids, lateral_ids=excluded.lateral_ids`,
      [dept.slug, r.id, r.title, r.sector, r.stage, r.level ?? null, r.levelName ?? null, r.levelIndex ?? null, r.levelTotal ?? null,
        r.x, r.y, r.description, r.skills, r.next, r.lateral ?? []]);
    clearCatalogCache();
    return { ok: true };
  });

/** Remove um cargo e todas as ligações que apontavam para ele (só admin). */
export const adminDeleteRole = createServerFn({ method: "POST" })
  .inputValidator((d: { deptSlug: string; roleId: string }) => {
    if (typeof d?.deptSlug !== "string" || typeof d?.roleId !== "string") throw new Error("invalid");
    return d;
  })
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("@/server/auth");
    await requireAdmin();
    const { loadCatalog, clearCatalogCache } = await import("@/server/catalog");
    const { sql } = await import("@/server/db");
    const dept = (await loadCatalog()).departments.find((d) => d.slug === data.deptSlug);
    if (!dept?.roles.some((r) => r.id === data.roleId)) throw new Error("Cargo não encontrado.");
    if (dept.start === data.roleId) throw new Error("Este é o cargo inicial do departamento e não pode ser removido.");
    await sql(
      `update roles set next_ids = array_remove(next_ids, $2), lateral_ids = array_remove(lateral_ids, $2) where dept_slug = $1`,
      [data.deptSlug, data.roleId]);
    await sql("delete from roles where dept_slug = $1 and id = $2", [data.deptSlug, data.roleId]);
    await sql("update users set cargo_atual_id = null where departamento_slug = $1 and cargo_atual_id = $2", [data.deptSlug, data.roleId]);
    clearCatalogCache();
    return { ok: true };
  });
