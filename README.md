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

Open **Career Assistant → Start voice conversation** in a supported browser on HTTPS or localhost. Sign in to use **Start live voice**. Live voice uses WebRTC, accepts interruptions while Sancara speaks, and saves the spoken turns to the current conversation. The microphone and speaker controls work independently. Detailed lookups go to the existing Sancara service and appear in chat.

Set **OPENAI_API_KEY** in the server's environment. For a local run, put it in **.env.local** and restart Vite. For deployment, set it in the Vercel project environment. The default model is **gpt-realtime-2.1**, which can be configured through **OPENAI_REALTIME_MODEL**. The voice-session endpoint checks the signed-in Firebase account and gives the browser a short-lived client credential. [OpenAI WebRTC setup](https://developers.openai.com/api/docs/guides/voice-webrtc)

If a connection drops, the app can open a new connection with recent transcript context. Interrupted native replies stay out of the saved transcript when playback did not finish. Choose **Use device voice** for browser-based speech recognition and playback, including as a guest or when live voice is unconfigured.

The browser records **sancara.live.end-of-turn-to-playout** in User Timing, from the observed end-of-speech event to the start-of-playout event. Measure live calls on target devices before treating this timing as a latency commitment.

Guest conversations can be exported during the current visit. Sign in to save and revisit chats. The resume editor restores your draft and step in the current browser tab. Choose **Export PDF** on the final preview and select **Save as PDF** in the print dialog.

## Checks

```sh
npm run typecheck
npm run lint
npm run test:run
npm run build
```

See [AUDIT.md](AUDIT.md) for findings, browser verification, and before-and-after performance measurements.
