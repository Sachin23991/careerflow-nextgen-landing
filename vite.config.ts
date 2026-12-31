import { defineConfig, loadEnv, type Connect } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { createVoiceSessionHandler } from "./server/voice-session.js";

function voiceSessionApi(mode: string) {
  const handler = createVoiceSessionHandler(loadEnv(mode, process.cwd(), ""));
  const mount = (server: { middlewares: Connect.Server }) => {
    server.middlewares.use("/api/voice-session", (request, response) => void handler(request, response));
  };
  return { name: "careerflow-voice-session", configureServer: mount, configurePreviewServer: mount };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), voiceSessionApi(mode), mode === "development" && componentTagger()].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
