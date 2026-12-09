import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { getMetrics } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { AdminGuard } from "@/components/AdminGuard";

export const Route = createFileRoute("/admin/metricas")({
  head: () => ({ meta: [{ title: "Métricas — Trilha de Carreira" }, { name: "robots", content: "noindex" }] }),
  component: () => <AdminGuard><Metrics /></AdminGuard>,
});

const monthLabel = (ym: string) => {
  const [y, m] = ym.split("-");
  return `${["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][Number(m) - 1]}/${y}`;
};

function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-sm bg-secondary">
      <div className="h-full bg-primary" style={{ width: `${max ? Math.max(4, (value / max) * 100) : 0}%` }} />
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-md border border-border bg-card p-5">
      <p className="text-xs uppercase tracking-widest text-muted-foreground">{label}</p>
      <p className="mt-2 font-display text-4xl tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Metrics() {
  const { enabled } = useAuth();
  const q = useQuery({ queryKey: ["metrics"], queryFn: () => getMetrics(), enabled, refetchOnWindowFocus: false });
  if (q.isPending) return <main className="mx-auto max-w-6xl px-6 py-12 text-muted-foreground">Carregando métricas…</main>;
  if (q.isError) return <main className="mx-auto max-w-6xl px-6 py-12">Não foi possível carregar as métricas: {(q.error as Error).message}</main>;
  const m = q.data;
  const maxViewers = Math.max(1, ...m.monthly.map((x) => x.viewers));
  const maxRole = Math.max(1, ...m.topRoles.map((x) => x.opens));
  const maxDept = Math.max(1, ...m.byDept.map((x) => x.opens));
  const current = m.monthly[0];

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <p className="font-display text-sm tracking-widest text-primary">⭐ ESTRELA-GUIA</p>
      <h1 className="mt-2 font-display text-3xl md:text-4xl">Colaboradores que abrem detalhes de cargos</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Métrica do projeto: quantos colaboradores abrem os detalhes de carreira de um cargo na pista a cada mês.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <Stat label="Mês atual" value={current?.viewers ?? 0} hint={current ? `colaboradores · ${current.opens} aberturas (${monthLabel(current.month)})` : "ainda sem cliques"} />
        <Stat label="Últimos 30 dias" value={m.activeLast30} hint="colaboradores distintos" />
        <Stat label="Cadastrados" value={m.totalUsers} hint="pessoas que já entraram" />
      </div>

      <section className="mt-10">
        <h2 className="font-display text-xl">Por mês</h2>
        {m.monthly.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">Nenhum clique registrado ainda.</p> : (
          <ul className="mt-4 flex flex-col gap-3">
            {m.monthly.map((x) => (
              <li key={x.month} className="grid grid-cols-[5rem_1fr_9rem] items-center gap-4 text-sm">
                <span>{monthLabel(x.month)}</span>
                <Bar value={x.viewers} max={maxViewers} />
                <span className="text-right tabular-nums"><strong>{x.viewers}</strong> colab. · {x.opens} aberturas</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <section>
          <h2 className="font-display text-xl">Cargos mais abertos <span className="text-sm text-muted-foreground">(30 dias)</span></h2>
          <ul className="mt-4 flex flex-col gap-3">
            {m.topRoles.length === 0 && <li className="text-sm text-muted-foreground">Sem dados.</li>}
            {m.topRoles.map((r) => (
              <li key={`${r.deptSlug}/${r.roleId}`} className="text-sm">
                <div className="flex justify-between gap-3"><span>{r.title} <span className="text-xs text-muted-foreground">· {r.deptName}</span></span><span className="tabular-nums">{r.opens}</span></div>
                <Bar value={r.opens} max={maxRole} />
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2 className="font-display text-xl">Por departamento <span className="text-sm text-muted-foreground">(30 dias)</span></h2>
          <ul className="mt-4 flex flex-col gap-3">
            {m.byDept.length === 0 && <li className="text-sm text-muted-foreground">Sem dados.</li>}
            {m.byDept.map((d) => (
              <li key={d.deptSlug} className="text-sm">
                <div className="flex justify-between gap-3"><span>{d.deptName}</span><span className="tabular-nums">{d.opens} aberturas · {d.viewers} colab.</span></div>
                <Bar value={d.opens} max={maxDept} />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
