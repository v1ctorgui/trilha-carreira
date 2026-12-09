import { dbConfigured, sql } from "@/server/db";
import { departments as staticDepartments, type Department, type Role, type Sector } from "@/data/career";

export type Catalog = { departments: Department[]; source: "db" | "static" };

type DeptRow = { slug: string; name: string; short: string; start_role_id: string; sectors: Record<string, Sector> };
type RoleRow = {
  dept_slug: string; id: string; title: string; sector: string; stage: string;
  level: string | null; level_name: string | null; level_index: number | null; level_total: number | null;
  x: string | number; y: string | number; description: string; skills: string[]; next_ids: string[]; lateral_ids: string[];
};

let cache: { at: number; data: Catalog } | null = null;
export const clearCatalogCache = () => { cache = null; };

function toRole(r: RoleRow): Role {
  const role: Role = {
    id: r.id, title: r.title, sector: r.sector, stage: r.stage, x: Number(r.x), y: Number(r.y),
    description: r.description, skills: r.skills, next: r.next_ids,
  };
  if (r.lateral_ids.length) role.lateral = r.lateral_ids;
  if (r.level) {
    role.level = r.level;
    if (r.level_name) role.levelName = r.level_name;
    if (r.level_index != null) role.levelIndex = r.level_index;
    if (r.level_total != null) role.levelTotal = r.level_total;
  }
  return role;
}

/** Trilhas do banco. Sem banco configurado (ou vazio / com erro), usa o career.ts como reserva. */
export async function loadCatalog(): Promise<Catalog> {
  const fallback: Catalog = { departments: staticDepartments, source: "static" };
  if (!dbConfigured()) return fallback;
  if (cache && Date.now() - cache.at < 15_000) return cache.data;
  try {
    const [depts, roles] = await Promise.all([
      sql<DeptRow>("select slug, name, short, start_role_id, sectors from departments order by position, slug"),
      sql<RoleRow>("select * from roles order by dept_slug, coalesce(level_index, 0), id"),
    ]);
    if (depts.length === 0) return fallback;
    const departments: Department[] = depts.map((d) => ({
      slug: d.slug, name: d.name, short: d.short, start: d.start_role_id, sectors: d.sectors,
      roles: roles.filter((r) => r.dept_slug === d.slug).map(toRole),
    }));
    const data: Catalog = { departments, source: "db" };
    cache = { at: Date.now(), data };
    return data;
  } catch (e) {
    console.error("catalog:", e);
    return fallback;
  }
}
