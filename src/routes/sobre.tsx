import { createFileRoute, Link } from "@tanstack/react-router";
import { useDepartments } from "@/lib/catalog";

const WHATSAPP = "https://wa.me/5543991689857?text=" + encodeURIComponent("Olá! Tenho uma dúvida sobre a Trilha de Carreira.");

export const Route = createFileRoute("/sobre")({
  head: () => ({ meta: [
    { title: "Sobre a ferramenta — Trilha de Carreira Grand Prix" },
    { name: "description", content: "Entenda o que é a Trilha de Carreira, como ler as pistas e quais dados a ferramenta registra." },
    { property: "og:title", content: "Sobre a ferramenta — Trilha de Carreira Grand Prix" },
    { property: "og:type", content: "website" },
  ] }),
  component: About,
});

const concepts = [
  { t: "Pista", d: "Cada departamento tem a sua pista: um mapa com todos os cargos da área e os caminhos entre eles." },
  { t: "Cargo (ponto na pista)", d: "Cada ponto é um cargo. Clique nele para ver a descrição, as competências e os níveis de senioridade." },
  { t: "Próxima volta", d: "São as promoções possíveis a partir do cargo escolhido, ou seja, a progressão dentro da carreira." },
  { t: "Ultrapassagem", d: "A linha tracejada mostra uma mudança de setor: um caminho lateral, sem precisar subir de nível." },
  { t: "Níveis", d: "Cargos como Analista têm etapas (Júnior, Pleno, Sênior ou Nível I, II, III), mostradas no painel do cargo." },
  { t: "Etapas da corrida", d: "Grid de Largada, Pit Stop, Chicane, Pódio e Bandeira Quadriculada indicam o momento da carreira em que o cargo está." },
];

function About() {
  const departments = useDepartments();
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <p className="font-display text-sm tracking-widest text-primary">ℹ️ SOBRE A FERRAMENTA</p>
      <h1 className="mt-3 font-display text-4xl leading-tight md:text-5xl">O que é a Trilha de Carreira?</h1>
      <p className="mt-5 text-lg text-muted-foreground">
        É uma ferramenta da <strong className="text-foreground">Programa Leilões</strong> para que cada colaborador enxergue
        para onde a sua carreira na empresa pode seguir: quais cargos existem na sua área, o que cada um exige e quais são os
        próximos passos possíveis, inclusive mudanças para outros setores.
      </p>
      <p className="mt-4 text-muted-foreground">
        Em vez de um organograma fixo, o caminho é apresentado como um circuito de Fórmula 1. Não existe uma única rota até
        a bandeira quadriculada: você escolhe o ponto de partida, planeja os pit stops e decide quando fazer uma ultrapassagem.
      </p>

      <section className="mt-12">
        <h2 className="font-display text-2xl">Para que serve</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-muted-foreground">
          <li>Conhecer os cargos da sua área e o que cada um faz.</li>
          <li>Ver quais competências desenvolver para chegar ao próximo passo.</li>
          <li>Descobrir caminhos laterais para outros setores.</li>
          <li>Marcar o cargo em que você está hoje e acompanhar a sua posição na pista.</li>
        </ul>
        <p className="mt-4 text-sm text-muted-foreground">
          A trilha é uma referência para conversas de desenvolvimento. Ela não define promoções, salários nem prazos: esses
          pontos seguem as políticas da empresa e a conversa com a sua liderança.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl">Como ler a pista</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {concepts.map((c) => (
            <div key={c.t} className="rounded-md border border-border bg-card p-5">
              <h3 className="text-lg font-semibold">{c.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{c.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl">Passo a passo</h2>
        <ol className="mt-4 list-decimal space-y-2 pl-5 text-muted-foreground">
          <li>Entre com a sua conta Google da empresa.</li>
          <li>Escolha o seu departamento no menu <strong className="text-foreground">Departamentos</strong>.</li>
          <li>Clique no cargo para abrir o painel com os detalhes. Use + e − (ou arraste) para ampliar a pista.</li>
          <li>Use <strong className="text-foreground">Estou aqui</strong> para marcar o seu cargo atual. Da próxima vez, a trilha abre nele.</li>
        </ol>
        <div className="mt-6 flex flex-wrap gap-2">
          {departments.map((d) => (
            <Link key={d.slug} to="/trilha/$dept" params={{ dept: d.slug }}
              className="rounded-sm border border-border px-3 py-1.5 text-sm transition-colors hover:border-primary">{d.name}</Link>
          ))}
        </div>
      </section>

      <section className="mt-12">
        <h2 className="font-display text-2xl">Acesso e dados</h2>
        <ul className="mt-4 list-disc space-y-2 pl-5 text-muted-foreground">
          <li>O acesso é só para quem tem e-mail <strong className="text-foreground">@programaleiloes.com</strong>, por login Google.</li>
          <li>Guardamos o seu nome, o seu e-mail e, se você marcar, o seu cargo atual.</li>
          <li>Registramos quais cargos são abertos na pista, para medir o uso da ferramenta e melhorar o conteúdo.</li>
          <li>Os painéis de uso mostram totais por mês, cargo e departamento, e só administradores têm acesso a eles.</li>
        </ul>
      </section>

      <section className="mt-12 rounded-md border border-border bg-card p-6">
        <h2 className="font-display text-2xl">Dúvidas ou sugestões?</h2>
        <p className="mt-2 text-muted-foreground">Faltou um cargo, ou algo está desatualizado? Fale com a gente pelo WhatsApp: +55 43 99168-9857</p>
        <a href={WHATSAPP} target="_blank" rel="noopener noreferrer"
          className="mt-4 inline-block rounded-sm bg-primary px-5 py-3 font-semibold text-primary-foreground hover:bg-primary/90">💬 Abrir conversa</a>
      </section>
    </main>
  );
}
