import { ArrowUp, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@tanstack/react-router";
import { Brand } from "./brand";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-background">
      <div className="mx-auto max-w-[90rem] px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
          <div>
            <Brand />
            <p className="mt-5 max-w-xs text-sm leading-6 text-muted-foreground">
              One intelligence layer for a business in motion.
            </p>
          </div>
          <div className="flex flex-wrap gap-x-8 gap-y-4 text-sm text-muted-foreground">
            <a className="transition-colors hover:text-foreground" href="#capabilities">Capabilities</a>
            <a className="transition-colors hover:text-foreground" href="#agentgate">AgentGate</a>
            <a className="transition-colors hover:text-foreground" href="#principles">Principles</a>
            <Link className="inline-flex items-center gap-1.5 transition-colors hover:text-foreground" to="/workspace" search={{ tool: undefined }}>
              Workspace <ArrowUpRight className="size-3.5" />
            </Link>
            <Button asChild variant="outline" size="icon" className="rounded-full"><a href="#top" aria-label="Back to top" title="Back to top"><ArrowUp /></a></Button>
          </div>
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t border-border pt-6 text-[0.68rem] uppercase tracking-[0.14em] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 AVENOR. Intelligence, governed.</p>
          <p>Human judgment stays in the loop.</p>
        </div>
      </div>
    </footer>
  );
}
