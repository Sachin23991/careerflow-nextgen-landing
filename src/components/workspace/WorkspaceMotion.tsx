import { useState } from "react";
import { Pause, Play } from "lucide-react";

export function WorkspaceMotion() {
  const [paused, setPaused] = useState(false);
  const label = paused ? "Play background motion" : "Pause background motion";
  return (
    <>
      <div className="work-motion" aria-hidden="true" data-paused={paused || undefined} />
      <button className="work-motion-toggle" type="button" onClick={() => setPaused(!paused)}
        aria-label={label} title={label}>
        {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
      </button>
    </>
  );
}
