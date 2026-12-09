import { describe, expect, it } from "vitest";
import { getDepartment } from "@/data/career";
import { validateRole, type RoleInput } from "@/lib/role-validation";

const dept = getDepartment("ti")!;
const base: RoleInput = {
  id: "analista-novo", title: "Analista Novo", sector: "dados", stage: "Grid de Largada",
  description: "Descrição do cargo.", skills: ["Dados"], next: ["gerente-ti"], lateral: [], x: 100, y: 200,
};

describe("validateRole", () => {
  it("accepts a valid new role and drops an empty lateral list", () => {
    const r = validateRole(base, dept, null);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.role.lateral).toBeUndefined();
  });

  it("rejects a duplicate id for a new role", () => {
    expect(validateRole({ ...base, id: "gerente-ti" }, dept, null).ok).toBe(false);
  });

  it("rejects bad ids, unknown sectors and out-of-map positions", () => {
    expect(validateRole({ ...base, id: "Com Espaço" }, dept, null).ok).toBe(false);
    expect(validateRole({ ...base, sector: "nao-existe" }, dept, null).ok).toBe(false);
    expect(validateRole({ ...base, x: 5000 }, dept, null).ok).toBe(false);
  });

  it("rejects links to missing roles or to itself", () => {
    expect(validateRole({ ...base, next: ["fantasma"] }, dept, null).ok).toBe(false);
    expect(validateRole({ ...base, next: ["analista-novo"] }, dept, null).ok).toBe(false);
  });

  it("does not let an existing role change its id", () => {
    const existing = dept.roles.find((r) => r.id === "gerente-ti")!;
    expect(validateRole({ ...base, id: "outro" }, dept, existing).ok).toBe(false);
  });

  it("requires a complete seniority level when any level field is set", () => {
    expect(validateRole({ ...base, level: "Jr." }, dept, null).ok).toBe(false);
    expect(validateRole({ ...base, level: "Jr.", levelName: "Júnior", levelIndex: 1, levelTotal: 3 }, dept, null).ok).toBe(true);
  });
});
