import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function AvenorMark({ className }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={cn("size-7", className)}
      viewBox="0 0 32 32"
      fill="none"
    >
      <path d="M16 3.5 28.5 16 16 28.5 3.5 16 16 3.5Z" stroke="currentColor" strokeWidth="1.4" />
      <path d="M16 8.5 23.5 16 16 23.5 8.5 16 16 8.5Z" fill="currentColor" />
      <path d="M16 0v8.5M32 16h-8.5M16 32v-8.5M0 16h8.5" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

export function Brand({ inverse = false }: { inverse?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="AVENOR home"
      className={cn(
        "group inline-flex items-center gap-3 text-foreground",
        inverse && "text-primary-foreground",
      )}
    >
      <AvenorMark className="size-6 transition-transform duration-500 group-hover:rotate-45" />
      <span className="font-display text-[0.95rem] font-semibold tracking-[0.24em]">AVENOR</span>
    </Link>
  );
}
