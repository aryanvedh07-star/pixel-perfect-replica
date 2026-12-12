import { useEffect, useRef } from "react";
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

export function ReferenceIntro() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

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

    // Failsafe: GSAP reveals [data-start="hidden"] about 0.3s after the scripts
    // run. If the CDN scripts fail or stall, the whole page (including the
    // workspace CTA) would stay invisible — reveal it statically instead.
    const revealHidden = () => {
      root.querySelectorAll<HTMLElement>('[data-start="hidden"]').forEach((element) => {
        if (window.getComputedStyle(element).visibility !== "visible") {
          element.style.visibility = "visible";
          element.style.opacity = "1";
        }
      });
    };
    const failsafeTimer = window.setTimeout(revealHidden, 5_000);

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
          await new Promise<void>((resolve, reject) => {
            script.src = source;
            script.async = false;
            script.onload = () => resolve();
            script.onerror = () => reject(new Error(`Unable to load reference animation script: ${source}`));
            container.appendChild(script);
          });
        } else {
          script.textContent = entry.text;
          container.appendChild(script);
        }
      }
    }

    initializeReference(root).catch((error: unknown) => {
      if (!cancelled) console.error("AVENOR reference animation initialization failed", error);
    });

    return () => {
      cancelled = true;
      window.clearTimeout(failsafeTimer);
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
  }, []);

  return (
    <div ref={rootRef} className="reference-runtime">
      <style>{referenceStyles + referenceOverrides}</style>
      <div dangerouslySetInnerHTML={{ __html: referenceMarkup }} />
    </div>
  );
}
