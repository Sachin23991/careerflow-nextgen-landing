import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { defaults, formats, languages, tones } from "../../config/assistant-preferences.js";

export type Preferences = typeof defaults;

interface Props {
  preferences: Preferences;
  onChange: (value: Preferences) => void;
  onClose: () => void;
}

export function ResponseSettings({ preferences, onChange, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (element.showModal) element.showModal();
    else element.open = true;
    return () => element.close?.();
  }, []);

  function field(key: keyof Preferences, label: string, choices: Record<string, string>) {
    return (
      <label>
        {label}
        <select value={preferences[key]} onChange={(event) => onChange({ ...preferences, [key]: event.target.value })}>
          {Object.entries(choices).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      </label>
    );
  }

  return (
    <dialog className="response-settings" ref={dialog} aria-labelledby="settings-title"
      onCancel={onClose} onClick={(event) => { if (event.target === dialog.current) onClose(); }}>
      <div>
        <header>
          <h2 id="settings-title">Customize Sancara</h2>
          <button type="button" aria-label="Close settings" onClick={onClose}><X size={19} /></button>
        </header>
        {field("language", "Reply & speech language", languages)}
        {field("format", "Written answers", formats)}
        {field("tone", "Voice tone", tones)}
        <p>These defaults apply to this chat. You can ask for a different language or format in any message.</p>
        <footer>
          <button type="button" onClick={() => onChange(defaults)}>Reset</button>
          <button type="button" className="chat-primary" onClick={onClose}>Done</button>
        </footer>
      </div>
    </dialog>
  );
}
