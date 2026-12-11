import { Link, useRouterState } from "@tanstack/react-router";
import { Check, ChevronDown } from "lucide-react";
import { useDepartments } from "@/lib/catalog";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function DeptMenu() {
  const { user, signOut } = useAuth();
  const departments = useDepartments();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const active = departments.find((d) => pathname === `/trilha/${d.slug}`);

  return (
    <div className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
      <div className="kerb-stripe h-1.5" />
      <nav className="mx-auto flex max-w-7xl items-center gap-3 overflow-x-auto px-6 py-3">
        <Link
          to="/"
          activeOptions={{ exact: true }}
          className="shrink-0 rounded-sm px-3 py-1.5 font-display text-sm tracking-widest text-primary transition-colors hover:bg-secondary data-[status=active]:bg-primary data-[status=active]:text-primary-foreground"
        >
          🏁 INÍCIO
        </Link>

        <DropdownMenu>
          <DropdownMenuTrigger
            className={
              "flex shrink-0 items-center gap-2 rounded-sm px-3 py-1.5 font-display text-sm tracking-widest transition-colors hover:bg-secondary data-[state=open]:bg-secondary data-[state=open]:text-primary-foreground " +
              (active ? "bg-secondary text-foreground" : "text-muted-foreground")
            }
          >
            <span className="text-xs uppercase">Departamentos</span>
            <span className="font-display text-sm text-primary">{departments.length}</span>
            <ChevronDown className="h-4 w-4 opacity-70" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="start"
            sideOffset={8}
            className="max-h-[70vh] w-72 overflow-y-auto rounded-md border-border bg-popover p-1.5 text-popover-foreground shadow-xl"
          >
            {departments.map((d, i) => {
              const isActive = active?.slug === d.slug;
              return (
                <DropdownMenuItem key={d.slug} asChild className="p-0 focus:bg-secondary">
                  <Link
                    to="/trilha/$dept"
                    params={{ dept: d.slug }}
                    className="flex w-full items-center gap-3 rounded-sm px-2.5 py-2 text-sm outline-none"
                  >
                    <span className="font-display w-6 shrink-0 text-xs text-muted-foreground">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="flex-1">
                      <span className="block font-semibold leading-tight">{d.name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {d.roles.length} cargos na pista
                      </span>
                    </span>
                    {isActive && <Check className="h-4 w-4 shrink-0 text-primary" />}
                  </Link>
                </DropdownMenuItem>
              );
            })}
          </DropdownMenuContent>
        </DropdownMenu>

        <Link
          to="/sobre"
          className="shrink-0 rounded-sm px-3 py-1.5 font-display text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:bg-secondary data-[status=active]:bg-secondary data-[status=active]:text-foreground"
        >
          Sobre
        </Link>

        {user?.isAdmin && (
          <>
            <Link to="/admin/metricas" className="shrink-0 rounded-sm px-3 py-1.5 font-display text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:bg-secondary data-[status=active]:bg-secondary data-[status=active]:text-foreground">Métricas</Link>
            <Link to="/admin/trilhas" className="shrink-0 rounded-sm px-3 py-1.5 font-display text-xs uppercase tracking-widest text-muted-foreground transition-colors hover:bg-secondary data-[status=active]:bg-secondary data-[status=active]:text-foreground">Editar trilhas</Link>
          </>
        )}

        {active && (
          <span className="ml-auto hidden shrink-0 items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground md:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            {active.name}
          </span>
        )}

        {user && (
          <div className={(active ? "" : "ml-auto ") + "flex shrink-0 items-center gap-2"}>
            <span className="hidden max-w-[12rem] truncate text-xs text-muted-foreground lg:inline">{user.email}</span>
            <Button variant="ghost" size="sm" onClick={() => void signOut()}>Sair</Button>
          </div>
        )}
      </nav>
    </div>
  );
}
