export const languages = {
  auto: "Auto",
  "en-US": "English",
  "hi-IN": "Hindi",
  "bn-IN": "Bengali",
  "ta-IN": "Tamil",
  "te-IN": "Telugu",
  "mr-IN": "Marathi",
  "es-ES": "Spanish",
  "fr-FR": "French",
  "de-DE": "German",
  "ar-SA": "Arabic",
  "ja-JP": "Japanese",
};

export const formats = { auto: "Auto", concise: "Summary", bullets: "Bullet points", detailed: "Step by step" };
export const tones = { natural: "Natural", calm: "Calm", lively: "Energetic" };
export const defaults = { language: "auto", format: "auto", tone: "natural" };

export function voiceGuidance(preferences) {
  const { language, tone } = preferences ?? defaults;
  return [
    language !== "auto" && Object.hasOwn(languages, language) && "Default to speaking in " + languages[language] + " unless asked to switch.",
    tone === "calm" && "Use a calm, measured, reassuring voice.",
    tone === "lively" && "Speak with energy and warmth at a brisk, clear pace.",
  ].filter(Boolean).join(" ");
}
