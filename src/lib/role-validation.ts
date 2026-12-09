import type { Department, Role } from "@/data/career";

/** Formato enviado pelo editor de trilhas. */
export type RoleInput = {
  id: string;
  title: string;
  sector: string;
  stage: string;
  description: string;
  skills: string[];
  next: string[];
  lateral: string[];
  x: number;
  y: number;
  level?: string | null;
  levelName?: string | null;
  levelIndex?: number | null;
  levelTotal?: number | null;
};

export const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,39}$/;
const MAP = { w: 1200, h: 780 };

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max + 1) : "");
const ids = (v: unknown) => (Array.isArray(v) ? v.filter((i): i is string => typeof i === "string") : []);

/**
 * Valida um cargo vindo do editor e devolve o Role limpo.
 * `existing` = cargo que já está no departamento (null quando é um cargo novo).
 */
export function validateRole(
  input: RoleInput,
  dept: Department,
  existing: Role | null,
): { ok: true; role: Role } | { ok: false; error: string } {
  const id = str(input?.id, 40);
  if (!ID_PATTERN.test(id)) return { ok: false, error: "O código do cargo deve ter só letras minúsculas, números e hífen (até 40)." };
  const exists = dept.roles.some((r) => r.id === id);
  if (!existing && exists) return { ok: false, error: `Já existe um cargo com o código "${id}".` };
  if (existing && existing.id !== id) return { ok: false, error: "O código de um cargo existente não pode ser alterado." };

  const title = str(input.title, 120);
  const stage = str(input.stage, 80);
  const description = str(input.description, 600);
  if (!title || title.length > 120) return { ok: false, error: "Informe o nome do cargo (até 120 caracteres)." };
  if (!stage || stage.length > 80) return { ok: false, error: "Informe a etapa da pista (até 80 caracteres)." };
  if (!description || description.length > 600) return { ok: false, error: "Informe a descrição (até 600 caracteres)." };
  if (!(input.sector in dept.sectors)) return { ok: false, error: "Setor inválido para este departamento." };

  const skills = ids(input.skills).map((s) => s.trim()).filter(Boolean);
  if (skills.length > 12 || skills.some((s) => s.length > 60)) return { ok: false, error: "Use até 12 competências de até 60 caracteres." };

  const x = Number(input.x), y = Number(input.y);
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < 0 || x > MAP.w || y < 0 || y > MAP.h)
    return { ok: false, error: `A posição deve ficar entre 0–${MAP.w} (x) e 0–${MAP.h} (y).` };

  const known = new Set(dept.roles.map((r) => r.id));
  known.add(id);
  const clean = (list: unknown) => [...new Set(ids(list))];
  const next = clean(input.next), lateral = clean(input.lateral);
  const bad = [...next, ...lateral].find((i) => !known.has(i) || i === id);
  if (bad) return { ok: false, error: `Ligação inválida: "${bad}" não existe neste departamento (ou aponta para o próprio cargo).` };

  const role: Role = {
    id, title, sector: input.sector, stage, x: Math.round(x), y: Math.round(y), description, skills, next,
  };
  if (lateral.length) role.lateral = lateral;

  const level = str(input.level, 10), levelName = str(input.levelName, 30);
  if (level || levelName || input.levelIndex || input.levelTotal) {
    const idx = Number(input.levelIndex), total = Number(input.levelTotal);
    if (!level || !levelName || !Number.isInteger(idx) || !Number.isInteger(total) || idx < 1 || total < idx || total > 9)
      return { ok: false, error: "Nível: preencha sigla, nome, posição e total (posição ≤ total)." };
    role.level = level;
    role.levelName = levelName;
    role.levelIndex = idx;
    role.levelTotal = total;
  }
  return { ok: true, role };
}
