import { describe, expect, it } from "vitest";
import { departments, getDepartment } from "@/data/career";

const suffix: Record<string, string> = { "Jr.": "jr", "Pl.": "pl", "Sr.": "sr", I: "i", II: "ii", III: "iii" };

function expectTrack(slug: string, baseId: string, levels: string[], finalNext: string[]) {
  const roles = getDepartment(slug)?.roles ?? [];
  const ids = levels.map((level, index) => index === 0 ? baseId : `${baseId}-${suffix[level]}`);
  ids.forEach((id, index) => {
    const role = roles.find((item) => item.id === id);
    expect(role?.level, `${slug}/${id} level`).toBe(levels[index]);
    expect(role?.next, `${slug}/${id} progression`).toEqual(index < ids.length - 1 ? [ids[index + 1]] : finalNext);
  });
}

describe("Career track structure", () => {
  it("contains all twelve active departments and removes the discontinued track", () => {
    expect(departments.map((department) => department.slug)).toEqual([
      "planejamento-eventos", "marketing", "gente-gestao", "juridico", "operacoes-leilao",
      "comercial-leiloes", "suprimentos", "credito-cadastro", "financeiro",
      "controladoria-contabilidade", "ti", "processos-comerciais",
    ]);
    expect(getDepartment("inteligencia-dados-projetos")).toBeUndefined();
  });

  it("uses unique roles and valid links in every department", () => {
    departments.forEach((department) => {
      const ids = department.roles.map((role) => role.id);
      expect(new Set(ids).size, `${department.slug} unique ids`).toBe(ids.length);
      expect(ids).toContain(department.start);
      department.roles.forEach((role) => {
        [...role.next, ...(role.lateral ?? [])].forEach((id) => expect(ids, `${department.slug}: ${role.id} → ${id}`).toContain(id));
      });
    });
  });
});

describe("Required seniority progressions", () => {
  it("adds Eventos consultant Jr. and Pl.", () => expectTrack("planejamento-eventos", "consultor", ["Jr.", "Pl."], ["sup-eventos"]));
  it("adds Planejamento analyst Jr., Pl. and Sr.", () => expectTrack("planejamento-eventos", "analista", ["Jr.", "Pl.", "Sr."], ["coord"]));
  it.each(["dp", "dho", "remuneracao", "tst"])("adds all three levels to Gente & Gestão: %s", (id) =>
    expectTrack("gente-gestao", id, ["Jr.", "Pl.", "Sr."], ["gerente-gg"]));
  it.each(["analista-jur", "analista-atend"])("adds all three levels to Jurídico: %s", (id) =>
    expectTrack("juridico", id, ["Jr.", "Pl.", "Sr."], ["gerente-jur"]));
  it.each(["analista-int", "analista-ext", "analista-adm-op"])("adds all three levels to Operações Leilão: %s", (id) =>
    expectTrack("operacoes-leilao", id, ["Jr.", "Pl.", "Sr."], ["coord-op", "coord-pos", "esp-pos"]));
  it("adds all three levels to Pós Leilão", () =>
    expectTrack("operacoes-leilao", "analista-pos", ["Jr.", "Pl.", "Sr."], ["coord-op", "coord-pos", "esp-pos"]));
  it("adds all three levels to Transporte Pós Leilão", () =>
    expectTrack("operacoes-leilao", "analista-transp", ["Jr.", "Pl.", "Sr."], ["coord-op", "coord-pos", "esp-transp"]));
  it("adds all three levels to Mobilidade and both coordinator options", () =>
    expectTrack("suprimentos", "analista-mobilidade", ["Jr.", "Pl.", "Sr."], ["coord-mobilidade", "coord-suprimentos"]));
  it("adds all three levels to Comprador", () => expectTrack("suprimentos", "comprador", ["Jr.", "Pl.", "Sr."], ["coord-suprimentos"]));
  it("adds Almoxarife I, II and III", () => expectTrack("suprimentos", "almoxarife", ["I", "II", "III"], ["comprador"]));
  it.each(["analista-cadastro", "analista-credito"])("adds all three levels to Crédito & Cadastro: %s", (id) =>
    expectTrack("credito-cadastro", id, ["Jr.", "Pl.", "Sr."], ["coord-credito", "esp-credito"]));
  it("adds all three levels to Cobrança and both coordinator options", () =>
    expectTrack("financeiro", "analista-cobranca", ["Jr.", "Pl.", "Sr."], ["coord-cobranca", "coord-tesouraria"]));
  it("adds all three levels to Tesouraria and both coordinator options", () =>
    expectTrack("financeiro", "analista-tesouraria", ["Jr.", "Pl.", "Sr."], ["coord-cobranca", "coord-tesouraria"]));
  it("adds all three levels to Controladoria", () =>
    expectTrack("controladoria-contabilidade", "analista-controladoria", ["Jr.", "Pl.", "Sr."], ["gerente-controladoria", "esp-orcamento", "esp-contabil"]));
  it("adds all three levels to BackOffice and its coordination option", () =>
    expectTrack("controladoria-contabilidade", "analista-backoffice", ["Jr.", "Pl.", "Sr."], ["gerente-controladoria", "coord-backoffice", "esp-orcamento", "esp-contabil"]));
  it("adds all three levels to Desenvolvedor de Sistemas", () => expectTrack("ti", "desenvolvedor", ["Jr.", "Pl.", "Sr."], ["coord-dev"]));
  it("adds all three levels to Infraestrutura T.I.", () => expectTrack("ti", "analista-infra", ["Jr.", "Pl.", "Sr."], ["coord-infra"]));
  it("moves Inteligência de Dados into T.I. with direct management progression", () =>
    expectTrack("ti", "analista-dados", ["Jr.", "Pl.", "Sr."], ["gerente-ti"]));
  it("adds all three levels to Analista Administrativo Comercial", () =>
    expectTrack("comercial-leiloes", "analista-adm", ["Jr.", "Pl.", "Sr."], ["coord-adm", "coord-junior"]));
  it("adds all three levels to Consultor de Vendas", () =>
    expectTrack("comercial-leiloes", "consultor-vendas", ["Jr.", "Pl.", "Sr."], ["consultor-leilao"]));
  it("adds all three levels to Consultor de Leilão", () =>
    expectTrack("comercial-leiloes", "consultor-leilao", ["Jr.", "Pl.", "Sr."], ["coord-junior"]));
  it("keeps Processos Comerciais limited to Jr. and Pl.", () => {
    expectTrack("processos-comerciais", "analista-processos", ["Jr.", "Pl."], ["sup-processos"]);
    expect(getDepartment("processos-comerciais")?.roles.some((role) => role.id === "analista-processos-sr")).toBe(false);
  });
});

describe("Seniority shown only in the detail card", () => {
  it("keeps every job title free of a level suffix", () => {
    departments.forEach((department) => department.roles.forEach((role) => {
      expect(role.title, `${department.slug}/${role.id}`).not.toMatch(/ (Jr\.|Pl\.|Sr\.|I{1,3})$/);
    }));
  });

  it("records the level name and its position in the sequence", () => {
    const analyst = getDepartment("marketing")?.roles.find((role) => role.id === "crm-pl");
    expect(analyst?.level).toBe("Pl.");
    expect(analyst?.levelName).toBe("Pleno");
    expect(analyst?.levelIndex).toBe(2);
    expect(analyst?.levelTotal).toBe(3);

    const almoxarife = getDepartment("suprimentos")?.roles.find((role) => role.id === "almoxarife-ii");
    expect(almoxarife?.levelName).toBe("Nível II");
    expect(almoxarife?.levelIndex).toBe(2);
    expect(almoxarife?.levelTotal).toBe(3);

    const coordinator = getDepartment("comercial-leiloes")?.roles.find((role) => role.id === "coord-pleno");
    expect(coordinator?.title).toBe("Coordenador de Leilão");
    expect(coordinator?.levelName).toBe("Pleno");
  });
});

describe("Corrected leadership connections", () => {
  it.each(["esp-transp", "esp-pos"])("allows Operações specialist %s to move into coordination", (id) => {
    expect(getDepartment("operacoes-leilao")?.roles.find((role) => role.id === id)?.next).toEqual(["coord-pos"]);
  });
  it.each(["lider-copa", "lider-manutencao", "copeiro"])("uses the corrected Suprimentos path for %s", (id) => {
    const expected = id === "copeiro" ? ["lider-copa"] : ["gerente-sup"];
    expect(getDepartment("suprimentos")?.roles.find((role) => role.id === id)?.next).toEqual(expected);
  });
  it("allows only Crédito & Cadastro coordination to progress directly to management", () => {
    const roles = getDepartment("credito-cadastro")?.roles ?? [];
    expect(roles.filter((role) => role.next.includes("gerente-credito")).map((role) => role.id)).toEqual(["coord-credito"]);
  });
});
