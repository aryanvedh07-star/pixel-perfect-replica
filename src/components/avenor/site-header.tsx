import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Brand } from "./brand";

const navigation = [
  { label: "Platform", href: "#platform" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "AgentGate", href: "#agentgate" },
  { label: "Principles", href: "#principles" },
];

export function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <header className="absolute inset-x-0 top-0 z-50 border-b border-border/70 bg-background/90 backdrop-blur-xl">
      <div className="mx-auto flex h-[4.75rem] max-w-[90rem] items-center justify-between px-5 sm:px-8 lg:px-12">
        <Brand />
        <nav aria-label="Main navigation" className="hidden items-center gap-8 lg:flex">
          {navigation.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="text-[0.72rem] font-medium tracking-[0.08em] text-muted-foreground transition-colors hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
        <Button asChild variant="enterpriseNav" size="auto"><Link to="/workspace" search={{ tool: undefined }}>
          <span className="hidden sm:inline">Launch AVENOR</span>
          <span className="sm:hidden">Launch</span>
          <ArrowUpRight className="size-3.5" strokeWidth={1.8} />
        </Link></Button>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label={menuOpen ? "Close navigation" : "Open navigation"} aria-expanded={menuOpen} aria-controls="mobile-navigation" onClick={() => setMenuOpen(!menuOpen)}>
          {menuOpen ? <X /> : <Menu />}
        </Button>
        </div>
      </div>
      {menuOpen && <nav id="mobile-navigation" aria-label="Mobile navigation" className="grid border-t border-border bg-background px-5 py-4 shadow-float lg:hidden">
        {navigation.map((item) => <a key={item.label} href={item.href} onClick={() => setMenuOpen(false)} className="border-b border-border py-3 text-sm text-muted-foreground transition-colors last:border-b-0 hover:text-foreground">{item.label}</a>)}
      </nav>}
    </header>
  );
}
