import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

function mountainAir() {
  const audio = new AudioContext();
  const bus = audio.createGain();
  bus.gain.value = 0;
  bus.connect(audio.destination);
  bus.gain.linearRampToValueAtTime(.32, audio.currentTime + 2.2);
  // A slowly moving low-pass filter gives the wind a soft, distant sound.
  const noise = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  const wind = audio.createBufferSource();
  wind.buffer = noise;
  wind.loop = true;
  const filter = audio.createBiquadFilter();
  filter.frequency.value = 480;
  const lfo = audio.createOscillator();
  const depth = audio.createGain();
  lfo.frequency.value = .075;
  depth.gain.value = 240;
  lfo.connect(depth).connect(filter.frequency);
  wind.connect(filter).connect(bus);
  wind.start();
  lfo.start();
  const notes = [293.66, 440, 587.33, 659.25, 880];
  let step = 0;
  function chime() {
    if (audio.state !== "running") return;
    const now = audio.currentTime;
    const pitch = notes[[0, 1, 3, 2, 1, 4, 3, 1][step++ % 8]];
    for (const harmonic of [1, 2.005, 3.012]) {
      const wave = audio.createOscillator();
      wave.frequency.value = pitch * harmonic;
      const envelope = audio.createGain();
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(.13 / harmonic ** 2, now + .12);
      envelope.gain.exponentialRampToValueAtTime(.0001, now + 5.8 / harmonic);
      wave.connect(envelope).connect(bus);
      wave.start();
      wave.stop(now + 6);
    }
  }
  const timer = window.setInterval(chime, 3400);
  function visibility() {
    if (document.hidden) void audio.suspend();
    else void audio.resume();
  }
  document.addEventListener("visibilitychange", visibility);
  void audio.resume().then(chime);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", visibility);
    bus.gain.cancelScheduledValues(audio.currentTime);
    bus.gain.setTargetAtTime(0, audio.currentTime, .025);
    window.setTimeout(() => void audio.close(), 150);
  };
}

export function Ambience() {
  const [enabled, setEnabled] = useState(false);
  const [available, setAvailable] = useState(typeof AudioContext !== "undefined");
  const stop = useRef<() => void>();
  useEffect(() => () => stop.current?.(), []);
  function toggle() {
    if (enabled) {
      stop.current?.();
      stop.current = undefined;
    } else {
      try { stop.current = mountainAir(); }
      catch { setAvailable(false); return; }
    }
    setEnabled(!enabled);
  }
  if (!available) return null;
  return (
    <button type="button" onClick={toggle} aria-pressed={enabled} aria-label="Ambient sound"
      title={enabled ? "Mute ambient sound" : "Play ambient sound"}>
      {enabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  );
}
