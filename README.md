# CareerFlow NextGen

CareerFlow offers voice and text career coaching, a guided resume builder, and tools for comparing job descriptions and finding opportunities.

## Run locally

Use Node.js 22 and run:

```sh
npm ci
npm run dev
```

Open [CareerFlow](http://localhost:8080). The app defaults to the existing public Firebase web configuration and Sancara API. Put environment overrides in `.env.local` when using a different project:

```env
VITE_FIREBASE_API_KEY=your-firebase-api-key
VITE_FIREBASE_PROJECT_ID=your-firebase-project-id
VITE_FIREBASE_AUTH_DOMAIN=your-firebase-project-id.firebaseapp.com
VITE_COUNSEL_API_URL=https://your-api.example/counsel
```

Google sign-in requires the provider to be enabled in Firebase and the current host to be listed under Authorized Domains.

## Voice, history, and resume drafts

Open **Career Assistant → Start voice conversation** in a supported browser on HTTPS or localhost. Sign in, choose a voice and turn-taking mode, and select **Start live voice**. Automatic mode uses semantic turn detection and keeps the microphone active while Sancara speaks. In push-to-talk mode, hold the button with a mouse, touch, Space, or Enter. Begin speaking when the status says **Listening** and release to send. The microphone and speaker mutes work independently. Use **Voice settings** to change the voice or turn-taking mode on a fresh connection.

Set **OPENAI_API_KEY** in the server's environment. For a local run, put it in **.env.local** and restart Vite. For deployment, set it in the Vercel project environment. The default model is **gpt-realtime-2.1**, which can be configured through **OPENAI_REALTIME_MODEL**. The voice-session endpoint checks the signed-in Firebase account and gives the browser a short-lived client credential. [OpenAI WebRTC setup](https://developers.openai.com/api/docs/guides/voice-webrtc)

The browser connects directly to OpenAI over WebRTC and requests echo cancellation and noise suppression. On interruption, the browser mutes playback as it processes the interruption signal, and OpenAI truncates the unplayed audio from its conversation state. The on-screen transcript and chat use completed replies. If a connection drops, a replacement connection receives recent saved turns from the current chat. Detailed answers and web lookups use the existing Sancara service. To remove a saved transcript, delete its conversation in chat history. **Use device voice** opens the browser speech recognition and playback fallback, including as a guest or when live voice is unconfigured. [Realtime turn-taking and interruption](https://developers.openai.com/api/docs/guides/realtime-conversations)

**Voice diagnostics** shows the most recent end-of-turn to audio-start, interruption signal to local mute, background lookup, and reply timeout measurements. Individual measurements are available in the browser's Performance timeline with the **sancara.live.** prefix. The automatic turn measurement starts when the server's end-of-speech event reaches the client. The push-to-talk measurement starts at button release.

For end-to-end acceptance, measure from the actual end of speech to the first audible reply and from the start of an interruption to audible silence. Record median and 95th-percentile times against the 1,000 ms and 200 ms targets. Repeat on a phone speaker, with Bluetooth, in background noise, and over Wi-Fi and cellular. Include mid-thought pauses, corrections, backgrounding, and a network drop during a reply.

Guest conversations can be exported during the current visit. Sign in to save and revisit chats. The resume editor restores your draft and step in the current browser tab. Choose **Export PDF** on the final preview and select **Save as PDF** in the print dialog.

## Checks

```sh
npm run typecheck
npm run lint
npm run test:run
npm run build
```

See [AUDIT.md](AUDIT.md) for findings, browser verification, and before-and-after performance measurements.
