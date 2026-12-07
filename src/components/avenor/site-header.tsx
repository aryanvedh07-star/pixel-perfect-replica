import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { Brand } from "./brand";

const navigation = [
  { label: "Platform", href: "#platform" },
  { label: "Capabilities", href: "#capabilities" },
  { label: "AgentGate", href: "#agentgate" },
  { label: "Principles", href: "#principles" },
];

export function SiteHeader() {
  return (
    <header className="absolute inset-x-0 top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-xl">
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
        <Link to="/workspace" search={{ tool: undefined }} className="button-header">
          <span className="hidden sm:inline">Launch AVENOR</span>
          <span className="sm:hidden">Launch</span>
          <ArrowUpRight className="size-3.5" strokeWidth={1.8} />
        </Link>
      </div>
    </header>
  );
}
