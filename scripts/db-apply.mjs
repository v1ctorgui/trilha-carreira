// Aplica database/schema.sql e, se o banco ainda não tem trilhas, database/seed.sql.
// Uso:  npm run db:apply                 → esquema + seed só se departments estiver vazio
//       npm run db:apply -- --force-seed → sobrescreve as trilhas do banco com o career.ts (PERDE as edições do admin)
import { readFileSync } from "node:fs";
import { Pool, neonConfig } from "@neondatabase/serverless";

if (!process.env.DATABASE_URL) {
  console.error("DATABASE_URL ausente. Rode com: npm run db:apply");
  process.exit(1);
}
neonConfig.webSocketConstructor = globalThis.WebSocket;
const force = process.argv.includes("--force-seed");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
try {
  await pool.query(readFileSync("database/schema.sql", "utf8"));
  console.log("ok: database/schema.sql");

  const empty = Number((await pool.query("select count(*)::int as n from departments")).rows[0].n) === 0;
  if (empty || force) {
    await pool.query(readFileSync("database/seed.sql", "utf8"));
    console.log(force && !empty ? "ok: database/seed.sql (sobrescrito, --force-seed)" : "ok: database/seed.sql");
  } else {
    console.log("seed ignorado: o banco já tem trilhas (use --force-seed para sobrescrever as edições).");
  }

  const { rows } = await pool.query(
    "select (select count(*) from departments) as departamentos, (select count(*) from roles) as cargos, (select count(*) from allowed_domains) as dominios");
  console.log(rows[0]);
} catch (e) {
  console.error("erro:", e.message);
  process.exitCode = 1;
} finally {
  await pool.end();
}
