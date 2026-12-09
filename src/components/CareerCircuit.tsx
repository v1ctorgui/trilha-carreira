import { useMemo, useState } from "react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackRoleOpen } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { LEAD, levelName, stewards, type Department, type Role } from "@/data/career";

type Edge = { from: string; to: string; lateral?: boolean };

function curve(a: Role, b: Role, bend = 0.18) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dx = b.x - a.x, dy = b.y - a.y;
  return `M${a.x},${a.y} Q${mx - dy * bend},${my + dx * bend} ${b.x},${b.y}`;
}

function roleLabel(title: string, maxChars = 14) {
  const lines: string[] = [];
  let line = "";
  title.split(" ").forEach((word) => {
    if (line && `${line} ${word}`.length > maxChars) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  });
  if (line) lines.push(line);
  return lines;
}

export function CareerCircuit({ dept }: { dept: Department }) {
  const { roles: allRoles, sectors } = dept;
  // Each Jr./Pl./Sr. family is shown once on the track; its levels live in the detail card.
  const { roles, baseOf, family } = useMemo(() => {
    const baseOf = new Map<string, string>();
    const family = new Map<string, Role[]>();
    allRoles.forEach((r) => {
      const base = r.levelIndex
        ? allRoles.find((b) => b.levelIndex === 1 && b.title === r.title && b.sector === r.sector) ?? r
        : r;
      baseOf.set(r.id, base.id);
      family.set(base.id, [...(family.get(base.id) ?? []), r]);
    });
    const uniq = (ids: string[], self: string) => [...new Set(ids.map((i) => baseOf.get(i) ?? i))].filter((i) => i !== self);
    const roles = allRoles.filter((r) => baseOf.get(r.id) === r.id).map((r) => {
      const members = family.get(r.id) ?? [r];
      const lateral = uniq(members.flatMap((m) => m.lateral ?? []), r.id);
      const merged: Role = { ...r, next: uniq(members.flatMap((m) => m.next), r.id) };
      if (lateral.length) merged.lateral = lateral; else delete merged.lateral;
      return merged;
    });
    return { roles, baseOf, family };
  }, [allRoles]);
  const getRole = (id: string) => roles.find((r) => r.id === (baseOf.get(id) ?? id)) as Role;
  const { user, setMyRole } = useAuth();
  // "Meu cargo atual": só vale dentro do departamento em que foi marcado.
  const mine = user && user.departamentoSlug === dept.slug ? user.cargoAtualId : null;
  const mineBase = mine ? baseOf.get(mine) ?? null : null;
  const [selected, setSelected] = useState<string>(mineBase ?? dept.start);
  const [saving, setSaving] = useState(false);
  const markMine = async (roleId: string) => {
    setSaving(true);
    try { await setMyRole(dept.slug, roleId); } catch (e) { console.error(e); } finally { setSaving(false); }
  };
  // Escolha feita pelo usuário (clique no cargo ou na lista) conta para a métrica Estrela-guia.
  const pick = (id: string) => {
    setSelected(id);
    // Falha de métrica nunca atrapalha a navegação.
    void trackRoleOpen({ data: { deptSlug: dept.slug, roleId: id } }).catch(() => {});
  };
  const [filter, setFilter] = useState<string>("all");
  const [zoom, setZoom] = useState(1);
  const role = getRole(selected);
  const levels = (family.get(role.id) ?? []).filter((r) => r.level);

  const edges = useMemo(() => {
    const out: Edge[] = [];
    const seen = new Set<string>();
    roles.forEach((r) => {
      r.next.forEach((n) => out.push({ from: r.id, to: n }));
      r.lateral?.forEach((n) => {
        const k = [r.id, n].sort().join("|");
        if (!seen.has(k)) { seen.add(k); out.push({ from: r.id, to: n, lateral: true }); }
      });
    });
    return out;
  }, [roles]);

  const reachable = new Set([...role.next, ...(role.lateral ?? [])]);
  const dim = (r: Role) => filter !== "all" && r.sector !== filter && r.sector !== LEAD;

  return (
    <main className="min-h-screen speed-lines">
      <header className="mx-auto flex max-w-7xl flex-wrap items-end justify-between gap-6 px-6 pt-10 pb-6">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-primary">Programa Leilões · {dept.name}</p>
          <h1 className="mt-2 text-4xl md:text-6xl">Trilha de Carreira <span className="text-primary">Grand Prix</span></h1>
          <p className="mt-3 max-w-2xl text-muted-foreground">
            Não existe um único caminho até a bandeira quadriculada. Escolha seu ponto de largada, faça seus pit stops
            e use as <strong className="text-foreground">ultrapassagens</strong> para mudar de setor.
          </p>
        </div>
        <div className="checkered h-14 w-28 rounded-sm opacity-90" aria-hidden />
      </header>

      <nav className="mx-auto flex max-w-7xl flex-wrap gap-2 px-6 pb-4">
        <FilterBtn active={filter === "all"} onClick={() => setFilter("all")} color="var(--foreground)">Todos os setores</FilterBtn>
        {Object.keys(sectors).filter((k) => k !== LEAD).map((s) => (
           <FilterBtn key={s} active={filter === s} onClick={() => setFilter(s)} color={sectors[s]?.color ?? "var(--foreground)"}>{sectors[s]?.name}</FilterBtn>
        ))}
      </nav>

      <section className="mx-auto grid max-w-7xl gap-6 px-6 pb-16 lg:grid-cols-[1fr_360px]">
        <div className="relative overflow-hidden rounded-lg border border-border bg-card">
          <TransformWrapper minScale={1} maxScale={4} onTransform={(_, state) => setZoom(state.scale)} doubleClick={{ disabled: true }} panning={{ excluded: ["cursor-pointer"] }}
            wheel={{ activationKeys: ["Control", "Meta"] }}>
            {({ zoomIn, zoomOut }) => <>
              <div className="relative z-10 flex items-center justify-end gap-1 border-b border-border bg-background p-1">
                <Button variant="ghost" size="icon" aria-label="Ampliar pista" title="Ampliar pista" disabled={zoom >= 4} onClick={() => zoomIn(0.3)}><ZoomIn /></Button>
                <span className="w-12 text-center text-xs tabular-nums text-muted-foreground" aria-live="polite">{Math.round(zoom * 100)}%</span>
                <Button variant="ghost" size="icon" aria-label="Reduzir pista" title="Reduzir pista" disabled={zoom <= 1} onClick={() => zoomOut(0.3)}><ZoomOut /></Button>
              </div>
              <TransformComponent wrapperClass="!w-full touch-none" contentClass="!w-full">
          <svg viewBox="0 0 1200 780" className="h-auto w-full" role="img" aria-label="Circuito da trilha de carreira">
            {/* edges as track */}
            {edges.map((e, i) => {
              const a = getRole(e.from), b = getRole(e.to);
              const d = curve(a, b, e.lateral ? 0.35 : 0.15);
               const color = sectors[b.sector === LEAD ? a.sector : b.sector]?.color ?? "var(--racing)";
              const faded = dim(a) || dim(b);
              const active = e.from === selected || (e.lateral && e.to === selected);
              if (e.lateral)
                return <path key={i} d={d} fill="none" stroke="var(--muted-foreground)" strokeWidth={active ? 3 : 2}
                  strokeDasharray="4 8" opacity={faded ? 0.1 : active ? 0.9 : 0.35} />;
              return (
                <g key={i} opacity={faded ? 0.12 : 1}>
                  <path d={d} fill="none" stroke="var(--kerb)" strokeWidth={30} strokeDasharray="14 14" opacity={0.5} />
                  <path d={d} fill="none" stroke="var(--asphalt)" strokeWidth={24} strokeLinecap="round" />
                  <path d={d} fill="none" stroke={color} strokeWidth={active ? 4 : 2} strokeDasharray="10 10"
                    className={active ? "racing-line" : ""} />
                </g>
              );
            })}

            {/* finish line */}
            <g transform="translate(1100 700)">
              {Array.from({ length: 12 }).map((_, i) => (
                <rect key={i} x={(i % 6) * 10 - 30} y={Math.floor(i / 6) * 10} width={10} height={10}
                  fill={(i + Math.floor(i / 6)) % 2 ? "var(--background)" : "var(--foreground)"} />
              ))}
            </g>
            <text x={60} y={760} fill="var(--muted-foreground)" fontSize={14} fontFamily="var(--font-display)">◀ GRID DE LARGADA</text>

            {/* nodes */}
            {roles.map((r) => {
              const isSel = r.id === selected;
              const isNext = reachable.has(r.id);
               const color = sectors[r.sector]?.color ?? "var(--racing)";
              return (
                <g key={r.id} transform={`translate(${r.x} ${r.y})`} className="cursor-pointer outline-none"
                  opacity={dim(r) ? 0.2 : 1} onClick={() => pick(r.id)}
                  tabIndex={0} role="button" aria-label={r.title}
                  onKeyDown={(e) => e.key === "Enter" && pick(r.id)}>
                  {(isSel || isNext) && <circle r={14} fill="none" stroke={isSel ? "var(--foreground)" : color} strokeWidth={2} className="pulse-ring" />}
                  <circle r={isSel ? 16 : 12} fill="var(--background)" stroke={color} strokeWidth={4} />
                  <circle r={isSel ? 7 : 4} fill={isSel ? "var(--foreground)" : color} />
                  {r.id === mineBase && (
                    <g transform="translate(17 -17)" aria-label="Seu cargo atual">
                      <circle r={9} fill="var(--primary)" stroke="var(--background)" strokeWidth={2} />
                      <text y={4} textAnchor="middle" fontSize={11} fill="var(--primary-foreground)">★</text>
                    </g>
                  )}
                   {(() => {
                     const lines = roleLabel(r.title);
                     const startY = -30 - (lines.length - 1) * 12;
                     return lines.map((line, index) => <text key={line} y={startY + index * 12} textAnchor="middle" fill="var(--foreground)" fontSize={13} fontWeight={700}
                       style={{ paintOrder: "stroke", stroke: "var(--card)", strokeWidth: 5 }}>{line}</text>);
                   })()}
                   {(isSel || zoom >= 1.5) && <text y={34} textAnchor="middle" fill={color} fontSize={10} letterSpacing={1.5}
                     style={{ paintOrder: "stroke", stroke: "var(--card)", strokeWidth: 4, textTransform: "uppercase" }}>{r.stage}</text>}
                </g>
              );
            })}

            {/* car */}
            <g style={{ transform: `translate(${role.x}px, ${role.y - 2}px)`, transition: "transform 0.7s cubic-bezier(.6,0,.2,1)" }}>
              <g transform="translate(18 -12)">
                <rect x={6} y={8} width={32} height={10} rx={5} fill="var(--racing)" />
                <rect x={0} y={4} width={6} height={18} rx={1} fill="var(--foreground)" />
                <rect x={38} y={6} width={6} height={14} rx={1} fill="var(--foreground)" />
                <circle cx={12} cy={20} r={5} fill="var(--background)" stroke="var(--foreground)" strokeWidth={1.5} />
                <circle cx={32} cy={20} r={5} fill="var(--background)" stroke="var(--foreground)" strokeWidth={1.5} />
                <circle cx={22} cy={9} r={3} fill="var(--accent)" />
              </g>
            </g>
          </svg>
              </TransformComponent>
            </>}
          </TransformWrapper>

          <div className="flex flex-wrap gap-5 border-t border-border px-5 py-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-2"><span className="h-1.5 w-6 rounded bg-asphalt ring-1 ring-kerb/40" /> Progressão na pista</span>
            <span className="flex items-center gap-2"><span className="w-6 border-t-2 border-dashed border-muted-foreground" /> Ultrapassagem (mudança de setor)</span>
            {user && <span className="flex items-center gap-2"><span className="text-primary">★</span> Seu cargo atual</span>}
            <span>Direção de prova: {stewards.join(" · ")}</span>
          </div>
        </div>

        <aside className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-lg border border-border bg-card">
             <div className="h-1.5" style={{ background: sectors[role.sector]?.color }} />
            <div className="p-6">
               <p className="text-xs font-semibold uppercase tracking-[0.25em]" style={{ color: sectors[role.sector]?.color }}>
                 {sectors[role.sector]?.name}
              </p>
              <h2 className="mt-2 text-2xl leading-tight">{role.title}</h2>
               <div className="mt-3 flex flex-wrap items-center gap-2">
                 <span className="inline-block rounded-sm bg-secondary px-2 py-1 text-xs font-semibold uppercase tracking-wider">
                   🏁 {role.stage}
                 </span>
               </div>
               <p className="mt-4 text-sm text-muted-foreground">{role.description}</p>

               {user && levels.length === 0 && (
                 mine === role.id
                   ? <p className="mt-4 text-sm font-semibold text-primary">★ Este é o seu cargo atual</p>
                   : <Button variant="secondary" size="sm" className="mt-4" disabled={saving} onClick={() => void markMine(role.id)}>★ Este é o meu cargo atual</Button>
               )}

               {levels.length > 0 && (
                 <div className="mt-4 rounded-sm border border-primary/40 bg-primary/5 px-3 py-2.5">
                   <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Níveis do cargo</p>
                   <ol className="mt-2 flex flex-col gap-1.5">
                     {levels.map((l, index) => (
                       <li key={l.id} className="flex items-center gap-2 text-sm">
                         <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">{index + 1}</span>
                         <span className="font-semibold">{l.levelName ?? levelName(l.level)}</span>
                         <span className="text-xs text-muted-foreground">· {l.stage}</span>
                         {user && (l.id === mine
                           ? <span className="ml-auto text-xs font-semibold text-primary">★ Você está aqui</span>
                           : <Button variant="ghost" size="sm" className="ml-auto h-6 px-2 text-xs" disabled={saving} onClick={() => void markMine(l.id)}>Estou aqui</Button>)}
                       </li>
                     ))}
                   </ol>
                   <p className="mt-2 text-xs text-muted-foreground">Evolua do nível 1 ao {levels.length} antes da próxima volta.</p>
                 </div>
               )}

              <h3 className="mt-5 text-xs uppercase tracking-widest text-muted-foreground">Telemetria · competências</h3>
              <ul className="mt-2 flex flex-wrap gap-2">
                {role.skills.map((s) => <li key={s} className="rounded-sm border border-border px-2 py-1 text-xs">{s}</li>)}
              </ul>
            </div>
          </div>

          <StepList getRole={getRole} sectors={sectors} title="Próxima volta" ids={role.next} onPick={pick} empty="Você cruzou a bandeira quadriculada! 🏆" />
          {role.lateral && <StepList getRole={getRole} sectors={sectors} title="Ultrapassagens possíveis" ids={role.lateral} onPick={pick} lateral />}
        </aside>
      </section>
    </main>
  );
}

function FilterBtn({ active, onClick, color, children }: { active: boolean; onClick: () => void; color: string; children: React.ReactNode }) {
  return (
     <Button variant="ghost" onClick={onClick}
      className={`flex items-center gap-2 rounded-sm border px-3 py-1.5 text-sm font-semibold transition-colors ${active ? "border-foreground bg-secondary" : "border-border text-muted-foreground hover:text-foreground"}`}>
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />{children}
     </Button>
  );
}

function StepList({ getRole, sectors, title, ids, onPick, empty, lateral }: { getRole: (id: string) => Role; sectors: Department["sectors"]; title: string; ids: string[]; onPick: (id: string) => void; empty?: string; lateral?: boolean }) {
  return (
    <div className="rounded-lg border border-border bg-card p-5">
      <h3 className="text-sm uppercase tracking-widest text-muted-foreground">{title}</h3>
      {ids.length === 0 ? <p className="mt-2 text-sm">{empty}</p> : (
        <ul className="mt-3 flex flex-col gap-2">
          {ids.map((id) => {
            const r = getRole(id);
            return (
              <li key={id}>
                 <Button variant="secondary" onClick={() => onPick(id)}
                  className="group flex w-full items-center justify-between rounded-sm bg-secondary px-3 py-2 text-left text-sm transition-colors hover:bg-primary hover:text-primary-foreground">
                  <span className="flex items-center gap-2">
                     <span className="h-2 w-2 rounded-full" style={{ background: sectors[r.sector]?.color }} />
                    <span>{r.title}</span>
                  </span>
                  <span className="text-xs opacity-70">{lateral ? "⇄" : "→"}</span>
                 </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
