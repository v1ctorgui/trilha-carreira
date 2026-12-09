// Gera database/seed.sql a partir de src/data/career.ts (fonte atual das trilhas).
// Uso: npm run db:seed   (precisa de Node 22.6+ por causa do import de .ts)
import { writeFileSync, mkdirSync } from "node:fs";
import { departments } from "../src/data/career.ts";

const q = (v) => (v == null ? "null" : `'${String(v).replace(/'/g, "''")}'`);
const arr = (a) => `array[${(a ?? []).map(q).join(",")}]::text[]`;

let sql = "-- Gerado por scripts/gen-seed.mjs — não edite à mão.\nbegin;\n";
departments.forEach((d, i) => {
  sql += `insert into public.departments (slug,name,short,start_role_id,sectors,position) values (${q(d.slug)},${q(d.name)},${q(d.short)},${q(d.start)},${q(JSON.stringify(d.sectors))}::jsonb,${i})
  on conflict (slug) do update set name=excluded.name, short=excluded.short, start_role_id=excluded.start_role_id, sectors=excluded.sectors, position=excluded.position;\n`;
  d.roles.forEach((r) => {
    sql += `insert into public.roles (dept_slug,id,title,sector,stage,level,level_name,level_index,level_total,x,y,description,skills,next_ids,lateral_ids) values (${q(d.slug)},${q(r.id)},${q(r.title)},${q(r.sector)},${q(r.stage)},${q(r.level)},${q(r.levelName)},${r.levelIndex ?? "null"},${r.levelTotal ?? "null"},${r.x},${r.y},${q(r.description)},${arr(r.skills)},${arr(r.next)},${arr(r.lateral)})
  on conflict (dept_slug,id) do update set title=excluded.title, sector=excluded.sector, stage=excluded.stage, level=excluded.level, level_name=excluded.level_name, level_index=excluded.level_index, level_total=excluded.level_total, x=excluded.x, y=excluded.y, description=excluded.description, skills=excluded.skills, next_ids=excluded.next_ids, lateral_ids=excluded.lateral_ids;\n`;
  });
});
sql += "commit;\n";

mkdirSync("database", { recursive: true });
writeFileSync("database/seed.sql", sql);
console.log(`seed.sql: ${departments.length} departamentos, ${departments.reduce((n, d) => n + d.roles.length, 0)} cargos`);
