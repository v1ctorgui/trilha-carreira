import { createFileRoute, notFound } from "@tanstack/react-router";
import { getDepartments } from "@/lib/api";
import { useDepartments } from "@/lib/catalog";
import { CareerCircuit } from "@/components/CareerCircuit";

export const Route = createFileRoute("/trilha/$dept")({
  loader: async ({ params }) => {
    const dept = (await getDepartments()).departments.find((d) => d.slug === params.dept);
    if (!dept) throw notFound();
    return { slug: dept.slug, name: dept.name };
  },
  head: ({ loaderData }) => {
    const name = loaderData?.name ?? "Departamento";
    return {
      meta: [
        { title: `Trilha de Carreira ${name} — Grand Prix` },
        { name: "description", content: `Explore a trilha de carreira de ${name} como um circuito de Fórmula 1.` },
        { property: "og:title", content: `Trilha de Carreira ${name} — Grand Prix` },
        { property: "og:description", content: "Cada cargo é uma etapa da pista: largada, pit stop, chicane e pódio." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
    };
  },
  component: DeptPage,
});

function DeptPage() {
  const { slug } = Route.useLoaderData();
  const dept = useDepartments().find((d) => d.slug === slug);
  if (!dept) throw notFound();
  // key inclui os cargos: ao editar a trilha, o circuito recarrega com os dados novos.
  return <CareerCircuit key={`${slug}:${dept.roles.length}`} dept={dept} />;
}
