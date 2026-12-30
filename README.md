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

Open **Career Assistant → Start voice conversation** in a supported browser on HTTPS or localhost. Allow microphone access. Sancara waits for a pause, reads its reply, and returns to listening. Turn off **Auto-send** and use **Send now** to control the end of a long answer. Use **Interrupt and listen** to stop an incoming reply.

Guest conversations can be exported during the current visit. Sign in to save and revisit chats. The resume editor restores your draft and step in the current browser tab. Choose **Export PDF** on the final preview and select **Save as PDF** in the print dialog.

## Checks

```sh
npm run typecheck
npm run lint
npm run test:run
npm run build
```

See [AUDIT.md](AUDIT.md) for findings, browser verification, and before-and-after performance measurements.
