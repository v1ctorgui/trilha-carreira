import { getRouteApi } from "@tanstack/react-router";
import type { Department } from "@/data/career";

const root = getRouteApi("__root__");

/** Departamentos carregados no root (banco, ou career.ts quando o banco não está configurado). */
export function useCatalog(): { departments: Department[]; source: "db" | "static" } {
  return root.useLoaderData();
}

export const useDepartments = () => useCatalog().departments;
