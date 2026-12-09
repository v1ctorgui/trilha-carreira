import { createFileRoute, Link } from "@tanstack/react-router";
import { useDepartments } from "@/lib/catalog";

const WHATSAPP = "https://wa.me/5543991689857?text=" + encodeURIComponent("Olá! Tenho uma dúvida sobre a Trilha de Carreira.");

export const Route = createFileRoute("/")({
  head: () => ({ meta: [
    { title: "Trilha de Carreira Grand Prix — Programa Leilões" },
    { name: "description", content: "Conheça as trilhas de carreira de cada departamento em um circuito de Fórmula 1 interativo." },
    { property: "og:title", content: "Trilha de Carreira Grand Prix — Programa Leilões" },
    { property: "og:description", content: "Veja para onde sua carreira pode acelerar: cargos, etapas e caminhos em cada departamento." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ] }),
  component: Home,
});

const steps = [
  { n: "01", t: "Escolha o departamento", d: "Use o menu no topo ou os cartões abaixo para entrar no circuito da sua área." },
  { n: "02", t: "Encontre seu cargo na pista", d: "Cada cargo é uma etapa da corrida: grid de largada, pit stop, chicane, pódio e bandeira quadriculada." },
  { n: "03", t: "Clique para ver os detalhes", d: "O carro anda até o cargo e o painel mostra a descrição, as habilidades e as próximas etapas possíveis." },
  { n: "04", t: "Amplie e explore", d: "Use os botões + e − (ou arraste a pista) para ver melhor. As ultrapassagens mostram mudanças entre setores." },
];

function Home() {
  const departments = useDepartments();
  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <section className="mb-14">
        <p className="font-display text-sm tracking-widest text-primary">🏁 BEM-VINDO AO GRAND PRIX</p>
        <h1 className="mt-3 font-display text-4xl leading-tight md:text-6xl">Trilha de Carreira</h1>
        <p className="mt-5 max-w-2xl text-lg text-muted-foreground">
          Aqui o organograma vira um circuito de Fórmula 1. Em vez de uma hierarquia fixa, você vê os caminhos
          que pode percorrer na empresa: onde está hoje, as próximas curvas e até as ultrapassagens para outros setores.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/trilha/$dept" params={{ dept: departments[0]!.slug }}
            className="rounded-sm bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90">Começar a corrida →</Link>
          <a href={WHATSAPP} target="_blank" rel="noopener noreferrer"
            className="rounded-sm border border-border px-5 py-3 font-semibold hover:bg-secondary">💬 Falar no WhatsApp</a>
        </div>
      </section>

      <section className="mb-14">
        <h2 className="mb-6 font-display text-2xl">Como navegar</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {steps.map((s) => (
            <div key={s.n} className="rounded-md border border-border bg-card p-5">
              <span className="font-display text-primary">{s.n}</span>
              <h3 className="mt-1 text-lg font-semibold">{s.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-14">
        <h2 className="mb-6 font-display text-2xl">Departamentos</h2>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {departments.map((d, i) => (
            <Link key={d.slug} to="/trilha/$dept" params={{ dept: d.slug }}
              className="rounded-md border border-border bg-card p-4 transition-colors hover:border-primary">
              <span className="text-xs text-muted-foreground">{String(i + 1).padStart(2, "0")}</span>
              <p className="font-semibold">{d.name}</p>
              <p className="text-xs text-muted-foreground">{d.roles.length} cargos na pista</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="rounded-md border border-border bg-card p-6">
        <h2 className="font-display text-2xl">Dúvidas ou sugestões?</h2>
        <p className="mt-2 text-muted-foreground">Fale com a gente pelo WhatsApp: +55 43 99168-9857</p>
        <a href={WHATSAPP} target="_blank" rel="noopener noreferrer"
          className="mt-4 inline-block rounded-sm bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90">💬 Abrir conversa</a>
      </section>
    </main>
  );
}
