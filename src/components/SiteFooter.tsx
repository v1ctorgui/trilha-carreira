export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="kerb-stripe h-1.5" />
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-6 py-6 text-sm text-muted-foreground">
        <span>Uma ferramenta da</span>
        {/* A logo é toda vermelha e tem fundo transparente: aparece direto sobre o rodapé. */}
        <img src="/logo-programa-leiloes.png" alt="Programa Leilões" width={137} height={77} className="h-12 w-auto shrink-0" />
        <span>© {new Date().getFullYear()} Programa Leilões</span>
      </div>
    </footer>
  );
}
