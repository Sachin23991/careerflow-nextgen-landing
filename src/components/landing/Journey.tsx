import { useEffect, useRef, useState, type ReactNode } from "react";
import type { createJourney } from "./journeyScene";

const stops = [
  ["features", "Sancara", "I"],
  ["how-it-works", "Resume", "II"],
  ["explore", "Opportunities", "III"],
];

export function Journey({ paused, children }: { paused: boolean; children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const refresh = useRef<() => void>();
  const [current, setCurrent] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const element = host.current!;
    const surface = canvas.current!;
    const chapters = Array.from(element.querySelectorAll<HTMLElement>(".landing-chapter"));
    let centers: number[] = [];
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const lowData = (navigator as Navigator & {connection?: {saveData?: boolean}}).connection?.saveData;
    let stage: ReturnType<typeof createJourney> | undefined;
    let active = false, disposed = false, failed = false, loading = false;
    let frame = 0, last = 0, time = 0, progress = 0, pointerX = 0, pointerY = 0;
    let sizeChanged = true, scrollChanged = true;
    const staticView = () => reduced?.matches || element.hasAttribute("data-still");

    function measure() {
      // Measure real chapter centers so text zoom, wrapping and small screens
      // change the travel distances without altering normal scrolling.
      centers = chapters.map((chapter) => {
        const rect = chapter.getBoundingClientRect();
        const offset = parseFloat(getComputedStyle(chapter).scrollMarginTop) || 0;
        return scrollY + rect.top + rect.height / 2 - (innerHeight + offset) / 2;
      });
      stage?.resize();
      sizeChanged = false;
    }
    function updatePosition() {
      if (sizeChanged) measure();
      const from = centers[1] <= scrollY ? 1 : 0;
      const t = Math.min(1, Math.max(0, (scrollY - centers[from]) / Math.max(1, centers[from + 1] - centers[from])));
      setCurrent(from + Math.round(t));
      const fraction = Math.min(1, Math.max(0, (t - .16) / .68));
      progress = centers[0] > scrollY ? -Math.min(1, (centers[0] - scrollY) / innerHeight) :
        from + fraction * fraction * (3 - 2 * fraction);
      scrollChanged = false;
    }
    function render(now: number) {
      frame = 0;
      if (!active || document.hidden || disposed) return;
      const still = staticView();
      if (scrollChanged || sizeChanged) updatePosition();
      if (!stage || still) return;
      if (now - last >= 32 || last === 0) {
        time += Math.min(70, now - last) / 1000;
        last = now;
        stage.draw(progress, time, pointerX, pointerY);
      }
      frame = requestAnimationFrame(render);
    }
    function queue() {
      if (!frame && active && !document.hidden) frame = requestAnimationFrame(render);
    }
    function scroll() { scrollChanged = true; queue(); }
    function resize() { sizeChanged = true; queue(); }
    function aim(event: PointerEvent) {
      if (!active || event.pointerType === "touch" || staticView()) return;
      pointerX = event.clientX / innerWidth - .5;
      pointerY = event.clientY / innerHeight - .5;
    }
    function fallback() {
      failed = true;
      stage?.dispose();
      stage = undefined;
      setReady(false);
    }
    async function load() {
      if (failed || !active || disposed || stage || loading || lowData || !window.WebGL2RenderingContext || staticView()) return;
      loading = true;
      try {
        const { createJourney } = await import("./journeyScene");
        if (!disposed && active && !staticView()) {
          stage = createJourney(surface);
          updatePosition();
          stage.draw(progress, 0, 0, 0);
          setReady(true);
          queue();
        }
      } catch {
        if (!disposed) fallback();
      } finally {
        loading = false;
      }
    }
    function sync() {
      setReady(Boolean(stage) && !staticView());
      if (active && !document.hidden) {
        sizeChanged = true;
        scroll();
        void load();
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }
    refresh.current = sync;
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      active = entry.isIntersecting && entry.intersectionRatio >= .001;
      sync();
    }, { threshold: .001 });
    if (observer) observer.observe(element);
    else { active = true; sync(); }
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(resize);
    resizeObserver?.observe(surface);
    if (element.previousElementSibling) resizeObserver?.observe(element.previousElementSibling);
    chapters.forEach((chapter) => resizeObserver?.observe(chapter));
    surface.addEventListener("webglcontextlost", fallback);
    window.addEventListener("scroll", scroll, { passive: true });
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", aim, { passive: true });
    document.addEventListener("visibilitychange", sync);
    reduced?.addEventListener("change", sync);
    return () => {
      disposed = true;
      refresh.current = undefined;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      resizeObserver?.disconnect();
      surface.removeEventListener("webglcontextlost", fallback);
      window.removeEventListener("scroll", scroll);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", aim);
      document.removeEventListener("visibilitychange", sync);
      reduced?.removeEventListener("change", sync);
      stage?.dispose();
    };
  }, []);
  useEffect(() => { refresh.current?.(); }, [paused]);

  return (
    <div ref={host} className="journey" data-ready={ready || undefined} data-still={paused || undefined} data-stop={current}>
      <div className="journey-stage">
        <div className="journey-sky" aria-hidden="true" />
        <canvas ref={canvas} aria-hidden="true" />
        <nav aria-label="Journey chapters" className="journey-route">
          {stops.map(([id, title, number], i) => (
            <a key={id} href={"#" + id} aria-label={title} aria-current={i === current ? "step" : undefined}>
              <span>{number}</span><small>{title}</small>
            </a>
          ))}
        </nav>
      </div>
      <div className="journey-content">{children}</div>
    </div>
  );
}
