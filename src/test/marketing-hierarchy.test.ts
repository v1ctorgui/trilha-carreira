import { describe, expect, it } from "vitest";
import { getDepartment } from "@/data/career";

const roles = getDepartment("marketing")?.roles ?? [];
const getRole = (id: string) => roles.find((role) => role.id === id);

describe("Marketing hierarchy and seniority", () => {
  it("removes the Digital & CRM supervisor", () => {
    expect(getRole("sup-digital")).toBeUndefined();
  });

  it.each(["crm", "mkt-digital", "perf", "designer", "video", "com", "com-int"])(
    "%s progresses through Jr., Pl. and Sr.",
    (id) => {
      expect(getRole(id)?.level).toBe("Jr.");
      expect(getRole(id)?.next).toEqual([`${id}-pl`]);
      expect(getRole(`${id}-pl`)?.level).toBe("Pl.");
      expect(getRole(`${id}-pl`)?.next).toEqual([`${id}-sr`]);
      expect(getRole(`${id}-sr`)?.level).toBe("Sr.");
    },
  );

  it.each(["com-int-sr", "com-sr", "designer-sr"])("%s can progress to the marketing coordinator", (id) => {
    expect(getRole(id)?.next).toEqual(["coord-mkt"]);
  });

  it("moves the senior video editor to junior graphic designer", () => {
    expect(getRole("video-sr")?.next).toEqual(["designer"]);
  });

  it.each(["crm-sr", "mkt-digital-sr", "perf-sr"])("%s offers coordination and specialist career moves", (id) => {
    expect(getRole(id)?.next).toContain("coord-mkt");
    expect(getRole(id)?.next.some((next) => next.startsWith("esp-"))).toBe(true);
  });

  it.each(["patrocinio", "esp-conteudo", "esp-criacao"])("%s shares the coordinator level without managing a team", (id) => {
    const specialist = getRole(id);
    const coordinator = getRole("coord-mkt");
    expect(specialist?.stage).toBe("Pit Stop · Chefe de Equipe");
    expect(specialist?.x).toBe(coordinator?.x);
    expect(specialist?.next).toEqual(["coord-mkt"]);
  });

  it("allows only the coordinator to progress directly to Head of Marketing", () => {
    expect(getRole("coord-mkt")?.next).toEqual(["head-mkt"]);
    expect(roles.filter((role) => role.next.includes("head-mkt")).map((role) => role.id)).toEqual(["coord-mkt"]);
  });
});
