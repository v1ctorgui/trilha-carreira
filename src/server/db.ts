import { neon } from "@neondatabase/serverless";

/** Segredos só existem no servidor (process.env). Nunca use prefixo VITE_ para eles. */
export function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Variável de ambiente ausente: ${name}`);
  return v;
}

export const dbConfigured = () => !!process.env["DATABASE_URL"] && !!process.env["SESSION_SECRET"] && !!process.env["GOOGLE_CLIENT_ID"];

/** Consulta parametrizada: sql("select ... where id = $1", [id]). Nunca concatene valores no texto. */
export async function sql<T = Record<string, unknown>>(text: string, params: unknown[] = []): Promise<T[]> {
  const run = neon(env("DATABASE_URL"));
  return (await run.query(text, params)) as T[];
}
