interface RecognitionResult {
  isFinal: boolean;
  0: { transcript: string };
}

export interface BrowserSpeechRecognition {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onspeechstart: (() => void) | null;
  onspeechend: (() => void) | null;
  onresult: ((event: { results: ArrayLike<RecognitionResult> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export function createRecognition(language = "auto"): BrowserSpeechRecognition | null {
  const browser = window as Window & {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  const Recognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  if (!Recognition) return null;
  const recognition = new Recognition();
  recognition.lang = language === "auto" ? navigator.language || "en-US" : language;
  recognition.continuous = true;
  recognition.interimResults = true;
  return recognition;
}

export function microphoneError(code?: string) {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Allow microphone access in your browser and try again.";
    case "audio-capture":
      return "No microphone is available. Connect a microphone and try again.";
    case "network":
      return "The browser speech service is unavailable. Check your connection or type your message.";
    case "language-not-supported":
      return "Voice recognition is unavailable for your browser language. You can type your message.";
    default:
      return "Voice recognition could not start. Use a supported browser or type your message.";
  }
}
