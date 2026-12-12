import { useEffect, useRef } from "react";
import { useNavigate } from "@tanstack/react-router";
import referenceMarkup from "./reference-markup.html?raw";
import referenceStyles from "./reference.css?raw";
import referenceOverrides from "./reference-overrides.css?raw";
import scriptManifest from "./reference-scripts.json";

interface ReferenceScript {
  attributes: Record<string, string>;
  text: string;
}

interface LenisInstance {
  destroy: () => void;
}

interface ReferenceWindow extends Window {
  ScrollTrigger?: {
    getAll: () => Array<{ kill: () => void }>;
  };
}

const scripts = scriptManifest as ReferenceScript[];

// Module deep links that the workspace route accepts as ?tool=…
const WORKSPACE_TOOLS = ["brain", "research", "finance", "email", "gate"] as const;

export function ReferenceIntro() {
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const root = rootRef.current;
    const content = contentRef.current;
    if (!root || !content) return;

    let cancelled = false;
    let lenis: LenisInstance | undefined;
    const referenceWindow = window as ReferenceWindow;
    const html = document.documentElement;
    const previousDomain = html.getAttribute("data-wf-domain");
    const previousPage = html.getAttribute("data-wf-page");
    const previousSite = html.getAttribute("data-wf-site");

    html.setAttribute("data-wf-domain", "gsap-webflow-offbrand.webflow.io");
    html.setAttribute("data-wf-page", "67fea42b19018db93e3fe13a");
    html.setAttribute("data-wf-site", "67fea42b19018db93e3fe132");

    const captureLenis = (event: Event) => {
      lenis = (event as CustomEvent<{ lenis?: LenisInstance }>).detail?.lenis;
    };
    window.addEventListener("GSAPReady", captureLenis);

    // Failsafe: GSAP reveals [data-start="hidden"] shortly after the scripts run.
    // If the CDN scripts fail or stall, the hero (and its workspace CTA) would
    // stay invisible, so reveal it statically without removing any animation.
    const revealHidden = () => {
      root.querySelectorAll<HTMLElement>('[data-start="hidden"]').forEach((element) => {
        if (window.getComputedStyle(element).visibility !== "visible") {
          element.style.visibility = "visible";
          element.style.opacity = "1";
        }
      });
    };
    const failsafeTimers = [window.setTimeout(revealHidden, 1_200), window.setTimeout(revealHidden, 3_500)];

    // Internal links inside the recovered markup (hero CTA, module deep links)
    // must open the real workspace through the client router instead of a full
    // page reload that loses the session.
    const onDocumentClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]");
      if (!anchor) return;
      const href = anchor.getAttribute("href") ?? "";
      if (!href.startsWith("/") || href.startsWith("//")) return;
      const [pathAndQuery = ""] = href.split("#");
      const [pathname = "", queryString = ""] = pathAndQuery.split("?");
      if (pathname !== "/" && pathname !== "/workspace") return;
      event.preventDefault();
      if (pathname === "/workspace") {
        const requested = new URLSearchParams(queryString).get("tool");
        const tool = WORKSPACE_TOOLS.find((value) => value === requested);
        void navigate({ to: "/workspace", search: { tool } });
      } else {
        void navigate({ to: "/" });
      }
    };
    root.addEventListener("click", onDocumentClick);

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) root.classList.add("reference-reduced-motion");

    async function initializeReference(container: HTMLDivElement) {
      if (reducedMotion) return;

      for (const entry of scripts) {
        if (cancelled) return;
        const script = document.createElement("script");
        const source = entry.attributes["src"];

        for (const [name, value] of Object.entries(entry.attributes)) {
          if (name !== "src") script.setAttribute(name, value);
        }

        if (source) {
          // A CDN library only has to be fetched and executed once per document;
          // re-appending it after a route remount would re-run its top level code.
          if (document.querySelector(`script[data-avenor-anim="${source}"]`)) continue;
          script.dataset["avenorAnim"] = source;
          await new Promise<void>((resolve, reject) => {
            script.src = source;
            script.async = false;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error(`Unable to load reference animation script: ${source}`));
            container.appendChild(script);
          });
        } else {
          // Wrapping the inline bootstrap keeps its declarations function-scoped,
          // so a remount cannot fail with "Identifier … has already been declared".
          script.textContent = `(function(){try{\n${entry.text}\n}catch(error){console.warn("AVENOR reference animation warning", error);}})();`;
          container.appendChild(script);
        }
      }
    }

    // The recovered reference markup is injected after hydration has committed
    // instead of during render: rendering it on the server produced hydration
    // mismatches, and mutating the tree mid-hydration does the same. The deferral
    // keeps React's tree authoritative while the markup (and its animations) load.
    const mountTimer = window.setTimeout(() => {
      if (cancelled) return;
      const target = contentRef.current;
      if (!target) return;
      if (!target.childElementCount) target.innerHTML = referenceMarkup;
      initializeReference(target).catch((error: unknown) => {
        revealHidden();
        if (!cancelled) console.error("AVENOR reference animation initialization failed", error);
      });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(mountTimer);
      failsafeTimers.forEach((timer) => window.clearTimeout(timer));
      root.removeEventListener("click", onDocumentClick);
      window.removeEventListener("GSAPReady", captureLenis);
      lenis?.destroy();
      referenceWindow.ScrollTrigger?.getAll().forEach((trigger) => trigger.kill());
      html.classList.remove("lenis", "lenis-smooth", "lenis-scrolling");
      document.body.classList.remove("lenis", "lenis-smooth", "lenis-scrolling");

      if (previousDomain === null) html.removeAttribute("data-wf-domain");
      else html.setAttribute("data-wf-domain", previousDomain);
      if (previousPage === null) html.removeAttribute("data-wf-page");
      else html.setAttribute("data-wf-page", previousPage);
      if (previousSite === null) html.removeAttribute("data-wf-site");
      else html.setAttribute("data-wf-site", previousSite);
    };
  }, [navigate]);

  return (
    <div ref={rootRef} className="reference-runtime">
      <style>{referenceStyles + referenceOverrides}</style>
      <div ref={contentRef} className="reference-content" />
    </div>
  );
}
