import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

const FlowScene = lazy(() => import("./WorkspaceScene"));
const motionQuery = "(prefers-reduced-motion: reduce)";
const dataSaverOn = () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

export function WorkspaceMotion({ mode }: { mode: "video" | "scene" }) {
  const surface = useRef<HTMLDivElement>(null);
  const manual = useRef(false);
  const [playing, setPlaying] = useState(() => !window.matchMedia(motionQuery).matches && !dataSaverOn());
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  const [tabVisible, setTabVisible] = useState(() => !document.hidden);
  const [failed, setFailed] = useState(false);
  const onUnavailable = useCallback(() => setFailed(true), []);

  useEffect(() => {
    const preference = window.matchMedia(motionQuery);
    const updatePreference = () => {
      if (!manual.current || preference.matches) setPlaying(!preference.matches && !dataSaverOn());
    };
    const updateTab = () => setTabVisible(!document.hidden);
    preference.addEventListener("change", updatePreference);
    document.addEventListener("visibilitychange", updateTab);
    const idle = window.requestIdleCallback?.(() => setReady(true), { timeout: 850 });
    const timer = idle === undefined ? window.setTimeout(() => setReady(true), 260) : undefined;
    const element = surface.current;
    const observer = typeof IntersectionObserver === "function"
      ? new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.08 })
      : null;
    if (element) observer?.observe(element);
    return () => {
      preference.removeEventListener("change", updatePreference);
      document.removeEventListener("visibilitychange", updateTab);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      clearTimeout(timer);
      observer?.disconnect();
    };
  }, []);

  const active = ready && playing && visible && tabVisible && !failed;

  return (
    <>
      <div ref={surface} className="work-motion" aria-hidden="true">
        {active && (mode === "video"
          ? <video className="work-motion-media" autoPlay muted loop playsInline preload="none" onError={onUnavailable}
              poster="/workspace-flow.webp" src="/workspace-flow.mp4" />
          : <Suspense fallback={null}><FlowScene onUnavailable={onUnavailable} /></Suspense>)}
      </div>
      {!failed && (
        <button className="work-motion-toggle" type="button" onClick={() => {
          manual.current = true;
          setPlaying((value) => !value);
        }} aria-label={playing ? "Pause background motion" : "Play background motion"}
          title={playing ? "Pause background motion" : "Play background motion"}>
          {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
        </button>
      )}
    </>
  );
}
