import { useMemo, useState } from "react";
import { createFileRoute, useRouter } from "@tanstack/react-router";
import { adminDeleteRole, adminSaveRole } from "@/lib/admin-api";
import { useCatalog } from "@/lib/catalog";
import { type Role } from "@/data/career";
import type { RoleInput } from "@/lib/role-validation";
import { AdminGuard } from "@/components/AdminGuard";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin/trilhas")({
  head: () => ({ meta: [{ title: "Editar trilhas — Trilha de Carreira" }, { name: "robots", content: "noindex" }] }),
  component: () => <AdminGuard><Editor /></AdminGuard>,
});

type Form = Omit<RoleInput, "skills" | "levelIndex" | "levelTotal" | "x" | "y"> & {
  skills: string; levelIndex: string; levelTotal: string; x: string; y: string;
};

const toForm = (r: Role): Form => ({
  id: r.id, title: r.title, sector: r.sector, stage: r.stage, description: r.description,
  skills: r.skills.join(", "), next: r.next, lateral: r.lateral ?? [],
  x: String(r.x), y: String(r.y),
  level: r.level ?? "", levelName: r.levelName ?? "", levelIndex: r.levelIndex ? String(r.levelIndex) : "", levelTotal: r.levelTotal ? String(r.levelTotal) : "",
});

const toInput = (f: Form): RoleInput => ({
  ...f,
  skills: f.skills.split(",").map((s) => s.trim()).filter(Boolean),
  x: Number(f.x), y: Number(f.y),
  levelIndex: f.levelIndex ? Number(f.levelIndex) : null,
  levelTotal: f.levelTotal ? Number(f.levelTotal) : null,
});

const field = "w-full rounded-sm border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary";

function Editor() {
  const router = useRouter();
  const { departments, source } = useCatalog();
  const [slug, setSlug] = useState(departments[0]?.slug ?? "");
  const dept = departments.find((d) => d.slug === slug) ?? departments[0]!;
  const [form, setForm] = useState<Form | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const sectorKeys = Object.keys(dept.sectors);
  const grouped = useMemo(
    () => sectorKeys.map((k) => ({ key: k, sector: dept.sectors[k]!, roles: dept.roles.filter((r) => r.sector === k) })),
    [dept, sectorKeys.join(",")],
  );

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => (f ? { ...f, [k]: v } : f));
  const edit = (r: Role) => { setForm(toForm(r)); setIsNew(false); setMsg(null); };
  const create = () => {
    setForm({ id: "", title: "", sector: sectorKeys[0] ?? "", stage: "Grid de Largada", description: "", skills: "", next: [], lateral: [], x: "600", y: "400", level: "", levelName: "", levelIndex: "", levelTotal: "" });
    setIsNew(true); setMsg(null);
  };

  const run = async (fn: () => Promise<unknown>, okText: string, after?: () => void) => {
    setBusy(true); setMsg(null);
    try {
      await fn();
      await router.invalidate();
      setMsg({ ok: true, text: okText });
      after?.();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    } finally { setBusy(false); }
  };

  const save = () => form && run(
    () => adminSaveRole({ data: { deptSlug: dept.slug, role: toInput(form), isNew } }),
    "Cargo salvo. A trilha já está atualizada para todos.", () => setIsNew(false));
  const remove = () => {
    if (!form || isNew || !window.confirm(`Remover "${form.title}"? As ligações que apontam para ele também serão removidas.`)) return;
    void run(() => adminDeleteRole({ data: { deptSlug: dept.slug, roleId: form.id } }), "Cargo removido.", () => setForm(null));
  };

  const toggle = (key: "next" | "lateral", id: string) =>
    setForm((f) => (f ? { ...f, [key]: f[key].includes(id) ? f[key].filter((x) => x !== id) : [...f[key], id] } : f));

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <p className="font-display text-sm tracking-widest text-primary">🛠 ADMINISTRAÇÃO</p>
      <h1 className="mt-2 font-display text-3xl md:text-4xl">Editar trilhas</h1>
      {source !== "db" && (
        <p role="alert" className="mt-4 rounded-sm border border-destructive/50 bg-destructive/10 px-3 py-2 text-sm">
          As trilhas ainda estão sendo lidas do arquivo, não do banco. Rode <code>npm run db:apply</code> para carregá-las no banco; só depois dá para editar.
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <label className="text-sm text-muted-foreground" htmlFor="dept">Departamento</label>
        <select id="dept" className={field + " max-w-xs"} value={dept.slug} onChange={(e) => { setSlug(e.target.value); setForm(null); setMsg(null); }}>
          {departments.map((d) => <option key={d.slug} value={d.slug}>{d.name}</option>)}
        </select>
        <Button onClick={create} disabled={source !== "db"}>+ Novo cargo</Button>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[320px_1fr]">
        <aside className="max-h-[75vh] overflow-y-auto rounded-lg border border-border bg-card p-3">
          {grouped.map(({ key, sector, roles }) => (
            <div key={key} className="mb-4">
              <p className="mb-1 px-2 text-xs font-semibold uppercase tracking-widest" style={{ color: sector.color }}>{sector.name}</p>
              {roles.map((r) => (
                <button key={r.id} type="button" onClick={() => edit(r)}
                  className={"block w-full rounded-sm px-2 py-1.5 text-left text-sm hover:bg-secondary " + (form?.id === r.id && !isNew ? "bg-secondary font-semibold" : "")}>
                  {r.title}{r.levelName ? <span className="text-xs text-muted-foreground"> · {r.levelName}</span> : null}
                  <span className="block text-[11px] text-muted-foreground">{r.id}</span>
                </button>
              ))}
              {roles.length === 0 && <p className="px-2 text-xs text-muted-foreground">Sem cargos.</p>}
            </div>
          ))}
        </aside>

        {!form ? (
          <div className="rounded-lg border border-dashed border-border p-10 text-center text-muted-foreground">
            Escolha um cargo na lista para editar, ou crie um novo.
          </div>
        ) : (
          <section className="rounded-lg border border-border bg-card p-6">
            <h2 className="font-display text-xl">{isNew ? "Novo cargo" : form.title}</h2>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <label className="text-sm">Código (único, sem espaços)
                <input className={field} value={form.id} disabled={!isNew} onChange={(e) => set("id", e.target.value.toLowerCase())} placeholder="ex.: analista-novo" />
              </label>
              <label className="text-sm">Nome do cargo
                <input className={field} value={form.title} maxLength={120} onChange={(e) => set("title", e.target.value)} />
              </label>
              <label className="text-sm">Setor
                <select className={field} value={form.sector} onChange={(e) => set("sector", e.target.value)}>
                  {sectorKeys.map((k) => <option key={k} value={k}>{dept.sectors[k]!.name}</option>)}
                </select>
              </label>
              <label className="text-sm">Etapa da pista
                <input className={field} value={form.stage} maxLength={80} onChange={(e) => set("stage", e.target.value)} />
              </label>
              <label className="text-sm md:col-span-2">Descrição
                <textarea className={field} rows={3} maxLength={600} value={form.description} onChange={(e) => set("description", e.target.value)} />
              </label>
              <label className="text-sm md:col-span-2">Competências (separadas por vírgula, até 12)
                <input className={field} value={form.skills} onChange={(e) => set("skills", e.target.value)} />
              </label>
            </div>

            <details className="mt-4 rounded-sm border border-border p-3">
              <summary className="cursor-pointer text-sm font-semibold">Nível de senioridade (opcional)</summary>
              <div className="mt-3 grid gap-3 sm:grid-cols-4">
                <label className="text-xs">Sigla (Jr., Pl., Sr., I…)<input className={field} value={form.level ?? ""} onChange={(e) => set("level", e.target.value)} /></label>
                <label className="text-xs">Nome (Júnior…)<input className={field} value={form.levelName ?? ""} onChange={(e) => set("levelName", e.target.value)} /></label>
                <label className="text-xs">Posição (1, 2, 3)<input className={field} inputMode="numeric" value={form.levelIndex} onChange={(e) => set("levelIndex", e.target.value)} /></label>
                <label className="text-xs">Total de níveis<input className={field} inputMode="numeric" value={form.levelTotal} onChange={(e) => set("levelTotal", e.target.value)} /></label>
              </div>
              <p className="mt-2 text-xs text-muted-foreground">Níveis do mesmo cargo precisam ter o mesmo nome e setor para aparecerem agrupados na pista.</p>
            </details>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {(["next", "lateral"] as const).map((key) => (
                <fieldset key={key} className="rounded-sm border border-border p-3">
                  <legend className="px-1 text-sm font-semibold">{key === "next" ? "Próxima volta (promoção)" : "Ultrapassagens (laterais)"}</legend>
                  <div className="max-h-44 overflow-y-auto">
                    {dept.roles.filter((r) => r.id !== form.id).map((r) => (
                      <label key={r.id} className="flex items-center gap-2 py-0.5 text-xs">
                        <input type="checkbox" checked={form[key].includes(r.id)} onChange={() => toggle(key, r.id)} />
                        {r.title}{r.levelName ? ` · ${r.levelName}` : ""}
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>

            <div className="mt-4">
              <p className="text-sm font-semibold">Posição na pista <span className="font-normal text-muted-foreground">— clique no mapa para mover</span></p>
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <label className="text-xs">x <input className={field + " inline w-24"} inputMode="numeric" value={form.x} onChange={(e) => set("x", e.target.value)} /></label>
                <label className="text-xs">y <input className={field + " inline w-24"} inputMode="numeric" value={form.y} onChange={(e) => set("y", e.target.value)} /></label>
              </div>
              <svg viewBox="0 0 1200 780" className="mt-2 w-full cursor-crosshair rounded-sm border border-border bg-background" role="img" aria-label="Mapa para posicionar o cargo"
                onClick={(e) => {
                  const box = e.currentTarget.getBoundingClientRect();
                  set("x", String(Math.round(((e.clientX - box.left) / box.width) * 1200)));
                  set("y", String(Math.round(((e.clientY - box.top) / box.height) * 780)));
                }}>
                {dept.roles.flatMap((r) => r.next.map((n) => {
                  const t = dept.roles.find((o) => o.id === n);
                  return t ? <line key={`${r.id}>${n}`} x1={r.x} y1={r.y} x2={t.x} y2={t.y} stroke="var(--muted-foreground)" strokeOpacity={0.3} strokeWidth={2} /> : null;
                }))}
                {dept.roles.filter((r) => r.id !== form.id).map((r) => (
                  <circle key={r.id} cx={r.x} cy={r.y} r={9} fill={dept.sectors[r.sector]?.color ?? "var(--racing)"} opacity={0.55}><title>{r.title}</title></circle>
                ))}
                <circle cx={Number(form.x) || 0} cy={Number(form.y) || 0} r={15} fill="var(--primary)" stroke="var(--foreground)" strokeWidth={3} />
              </svg>
            </div>

            {msg && <p role="status" className={"mt-4 rounded-sm border px-3 py-2 text-sm " + (msg.ok ? "border-primary/50 bg-primary/10" : "border-destructive/50 bg-destructive/10")}>{msg.text}</p>}
            <div className="mt-5 flex flex-wrap gap-3">
              <Button onClick={() => void save()} disabled={busy}>{busy ? "Salvando…" : "Salvar cargo"}</Button>
              {!isNew && <Button variant="outline" onClick={remove} disabled={busy}>Remover cargo</Button>}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
