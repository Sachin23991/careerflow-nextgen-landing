import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";
import type { mountOrb } from "./orbScene";
import "./sancara-mark.css";

export function SancaraMark({ suspended = false }: { suspended?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [paused, setPaused] = useState(false);
  const [available, setAvailable] = useState(false);
  const refresh = useRef<(pause: boolean) => void>();

  useEffect(() => {
    const container = host.current;
    if (!container || !window.matchMedia || !window.WebGL2RenderingContext ||
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = typeof IntersectionObserver === "undefined";
    let stopped = false;
    let loading = false;
    let failed = false;
    let scene: ReturnType<typeof mountOrb> | undefined;
    const surface = document.createElement("canvas");

    function dispose() {
      failed = true;
      surface.removeEventListener("webglcontextlost", unavailable);
      surface.remove();
      scene?.dispose();
    }
    function unavailable() {
      dispose();
      setAvailable(false);
    }
    function running() {
      return visible && !document.hidden && !reduced.matches && !stopped && !failed;
    }
    async function update() {
      if (failed) return;
      if (scene) {
        scene.setRunning(running());
        setAvailable(!reduced.matches);
      } else if (!loading && running()) {
        loading = true;
        try {
          const { mountOrb } = await import("./orbScene");
          if (!running() || !container) return;
          surface.addEventListener("webglcontextlost", unavailable);
          container.appendChild(surface);
          scene = mountOrb(surface);
          scene.setRunning(true);
          setAvailable(true);
        } catch {
          unavailable();
        } finally {
          loading = false;
        }
      }
    }
    refresh.current = (pause) => { stopped = pause; void update(); };
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      void update();
    }) : null;
    observer?.observe(container);
    reduced.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    void update();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
      reduced.removeEventListener("change", update);
      refresh.current = undefined;
      dispose();
    };
  }, []);
  useEffect(() => { refresh.current?.(paused || suspended); }, [paused, suspended]);
  return (
    <div className="sancara-mark">
      <div className="sancara-orb" ref={host} aria-hidden="true" />
      {available && !suspended && (
        <button type="button" aria-label={paused ? "Play 3D animation" : "Pause 3D animation"} onClick={() => setPaused(!paused)}>
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
      )}
    </div>
  );
}
