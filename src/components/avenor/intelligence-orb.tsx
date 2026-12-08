import { useRef, type PointerEvent } from "react";
import { Braces, FileSearch, Mail, Network, ShieldCheck } from "lucide-react";

export function IntelligenceOrb() {
  const stageRef = useRef<HTMLDivElement>(null);

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    stageRef.current?.style.setProperty("--parallax-x", `${x * 12}`);
    stageRef.current?.style.setProperty("--parallax-y", `${y * 12}`);
  }

  function resetParallax() {
    stageRef.current?.style.setProperty("--parallax-x", "0");
    stageRef.current?.style.setProperty("--parallax-y", "0");
  }

  return (
    <div
      className="intelligence-stage reveal-scale"
      onPointerMove={handlePointerMove}
      onPointerLeave={resetParallax}
      aria-label="Abstract silver intelligence sphere surrounded by orbiting data signals"
      role="img"
    >
      <div className="stage-grid" aria-hidden="true" />
      <div className="intelligence-axis axis-horizontal" aria-hidden="true" />
      <div className="intelligence-axis axis-vertical" aria-hidden="true" />
      <div ref={stageRef} className="orb-parallax">
        <div className="orb-aura" aria-hidden="true" />
        <div className="orbital orbital-outer" aria-hidden="true" />
        <div className="orbital orbital-middle" aria-hidden="true" />
        <div className="orbital orbital-inner" aria-hidden="true" />
        <div className="orbital-node node-one" aria-hidden="true" />
        <div className="orbital-node node-two" aria-hidden="true" />
        <div className="orb-shell" aria-hidden="true">
          <div className="orb-latitude latitude-one" />
          <div className="orb-latitude latitude-two" />
          <div className="orb-longitude" />
          <div className="orb-glint" />
          <div className="orb-core" />
        </div>
        <span className="particle particle-one" aria-hidden="true" />
        <span className="particle particle-two" aria-hidden="true" />
        <span className="particle particle-three" aria-hidden="true" />
        <span className="particle particle-four" aria-hidden="true" />
        <span className="particle particle-five" aria-hidden="true" />
      </div>

      <div className="float-card float-card-one">
        <span className="float-icon"><FileSearch className="size-3.5" strokeWidth={1.6} /></span>
        <span><span className="float-label">Research</span><span className="float-value">Evidence & context</span></span>
      </div>
      <div className="float-card float-card-two">
        <span className="float-icon"><Network className="size-3.5" strokeWidth={1.6} /></span>
        <span><span className="float-label">Company Brain</span><span className="float-value">Your source material</span></span>
      </div>
      <div className="float-card float-card-three">
        <span className="float-icon"><ShieldCheck className="size-3.5" strokeWidth={1.6} /></span>
        <span><span className="float-label">AgentGate</span><span className="float-value">Human oversight</span></span>
      </div>
      <div className="float-glyph float-glyph-one" aria-hidden="true"><Mail className="size-4" strokeWidth={1.4} /></div>
      <div className="float-glyph float-glyph-two" aria-hidden="true"><Braces className="size-4" strokeWidth={1.4} /></div>
    </div>
  );
}
