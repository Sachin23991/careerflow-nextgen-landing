# CareerFlow audit

## Sancara visual teaching and Space check

- The live Space at revision `7b3c68185cb3bc3a5da9e60c06efa6b115a24b60` accepted `query` and `session_id`. Its counselor awaited a complete answer before yielding it. The health endpoint returned `critical`, and a sample water-cycle lesson hit the client’s 45-second inactivity limit. The integration patch applied successfully to an isolated copy of that revision. The optimized Python handler was tested locally with simulated provider streams. [Hosted API](https://huggingface.co/spaces/Sachin21112004/DreamFlow-AI/blob/main/api.py) · [Counselor](https://huggingface.co/spaces/Sachin21112004/DreamFlow-AI/blob/main/counselor.py)
- In **Sancara → Visualize**, type a topic or select an editable example. A compatible reply can produce a step diagram or a numerical chart. Tree rerooting accepts connected, unweighted JSON edge lists of up to nine nodes with short alphanumeric labels. Label/value comparisons and tree distances are computed locally, independently of the model reply.
- Chromium checks on the production build covered WebGL pause, resume, reduced motion, the editable tree starter, moving the root across an edge, the local chart and the original Markdown table. The interactive water-cycle walkthrough used a simulated response. The mobile check used a 390 px viewport. The signed-out dashboard route redirected to login.
- The resume builder’s Three.js scene now batches 84 separate ribbon contours into three indexed line draws. The Sancara scene loads after the composer and releases its renderer when hidden. Desktop and mobile timings below are from the earlier review.

## Sancara interface and reliability review

The updated workspace puts typing, dictation, voice and reply preferences in one composer. The starting prompts insert editable text. Title search covers loaded history, with 40 older conversations available per expansion. These choices draw on [ChatGPT's sidebar search](https://help.openai.com/en/articles/10056348-finding-your-chats-projects-and-files-in-chatgpt) and [Claude's tone and format controls](https://support.claude.com/en/articles/10185728-use-claude-s-personalization-features).

| Check | Observed result and limits |
| --- | --- |
| Local page load | In two Chromium runs against the Vite production preview, the composer appeared in 334 and 511 ms at desktop width. A phone-width reload with cache disabled, 90 ms latency and 800 KB/s download took 557 and 823 ms. These measure DOM availability on localhost. |
| Recovery and accessibility | Checked the light and dark layouts down to 320 px. Verified offline draft retention in the open tab, keyboard submission and retry after a simulated HTTP 429. Screen reader announcements and reduced motion are implemented. A hardware screen reader session is still pending. |
| Answer quality | Two simultaneous live probes returned a Hindi explanation and two on-topic DFS practice questions. The explanation exceeded the requested sentence count. Added a sentence boundary check for direct, plain-text one-sentence requests, with a regression case for Hindi and appended links. The model can still produce inaccurate answers. |
| Availability | Successful live requests via the frontend service took roughly 3.7–8.1 seconds. Later probes hit the 45-second idle timeout. The Space reported critical health. Its deployed API accepts the older query and session fields. The local structured handler requires a Space deployment. [DreamFlow API](https://huggingface.co/spaces/Sachin21112004/DreamFlow-AI/blob/main/api.py) |
| Scale | A simulated 40-chat test checks that cancelling one request leaves other requests and contexts intact. Production capacity under sustained load remains unmeasured. |
| Preferences and privacy | Reply language, written format and voice tone apply within the current chat view. Browser performance entries record timing and outcome locally without message text. The AI service receives the prompt and recent context. Deleting a Firestore conversation clears its saved messages there. The deployed Space has its own history handling. [Space handler](https://huggingface.co/spaces/Sachin21112004/DreamFlow-AI/blob/main/counselor.py) |
| Voice and integrations | Live voice requires a server OpenAI credential and Firebase sign-in. Browser voice depends on installed speech services. The UI offers 11 language defaults plus Auto. Real device coverage, live audio latency and calendar actions remain open. Offline use covers drafting and reading loaded content. |

## Rebuild findings

| Area | Finding | Fix |
| --- | --- | --- |
| Voice capture | An unchanged interim transcript could submit after 850 ms even while the browser still detected speech. Browser recognition ending could also submit the first half of a turn. | Wait for a speech-end interval, carry words across recognition restarts, and call `stop()` to collect the final transcript before sending. Auto-send can be turned off for long answers, with **Send now** under the speaker’s control. |
| Voice playback | A sentence could wait for the next backend chunk, and animation ran while every response chunk was being displayed. | Start speaking completed sentences from the stream, bound long speech segments, and batch transcript display updates. Abort the old request and playback when the user interrupts. |
| Landing performance | A full-screen intro blocked the first action. The landing route also loaded animation libraries, scroll-driven sections, and a remote font. | Rebuilt the landing page with immediate navigation, static layouts, system fonts, responsive WebP, and native FAQ disclosure controls. |
| App performance | Chat rendered animated Markdown while chunks arrived, scrolled people away from older messages, and loaded full Firebase libraries and multi-megabyte logos on the main paths. | Render plain text while streaming, import Markdown for finished replies, follow the bottom only when the reader is there, and defer the Firestore history code. |
| Account flows | Firebase placeholders and a nonexistent welcome-email endpoint previously interfered with sign-in. The existing UI also depended on large animation and illustration assets. | Restore the existing public Firebase defaults, keep signup/sign-in and reset screens lightweight, and write the profile separately from navigation. |
| Chat and PDF | Saved history and active replies could compete for display. The PDF's built-in font could corrupt text outside the supported character set. | Merge cloud and local messages by ID, keep streaming replies separate, and use the browser print dialog for scripts that require system fonts. |
| Resume | View Templates had no destination, the wizard could skip specialization, reloads lost in-progress work, and Clear Draft merely changed steps. | Make templates navigable, preserve drafts and step position in the current tab, add confirmed clearing, and verify PDF export after all 13 steps. |
| Dashboard | Old entries linked to absent routes or placeholder screens. | Rebuild the tool directory with real searches, external resources, and a locally calculated resume keyword comparison. |
| Startup and lint | A global error overlay used raw error HTML and could cover the app after a background failure. Theme changes left stale classes behind. An unused Express template had 19 lint errors and no active routes. | Use a React error boundary, keep exactly one active palette class, and remove the obsolete server template. Vite remains the local app and build entry point. |

## Measured under mobile throttling

Same local production preview, Chrome at 390 × 844, 4× CPU slowdown, 1.6 Mbps downlink, 100 ms simulated latency, cold cache. These are lab measurements.

| Metric | Before | Rebuilt |
| --- | ---: | ---: |
| Main landing action clickable | 17.25 s | 1.66 s |
| Largest Contentful Paint | 5.03 s | 1.97 s |
| Observed transferred resource bytes | 512,872 | 195,000 |
| Longest main-thread task | 1,664 ms | 264 ms |
| Main JavaScript bundle, raw | 902 kB | 247 kB |

## Verification

- The production build, TypeScript check, and all 25 automated tests passed. Repository-wide lint reported zero errors. Existing React Fast Refresh advisories remain at warning level.
- Chrome checked the landing page and FAQ at mobile and desktop sizes, Google’s account chooser, and the protected-dashboard redirect.
- A temporary Firebase account verified email signup, live chat history, rename, reload, reopen, delete, sign-out, and the dashboard searches and directory links. The test account and its data were removed.
- Two simulated microphone turns used the live Sancara service. No request was sent while speech was ongoing, during a short pause, or while waiting for **Send now**.
- Chrome downloaded a guest conversation PDF, preserved Devanagari text in the Unicode print path, and completed the resume wizard using keyboard selection. It also restored the draft after reload, printed the resume, and honored both cancellation and confirmation of clearing the draft.
- Completing Google consent requires an interactive Google account. Actual microphone recognition and speaker output still need a device check. The changes are local and have yet to be deployed.
- Historical Git commits contain an AssemblyAI key and a Google Cloud service-account credential. Provider access is required to revoke or rotate them.

## Research

- Browser speech-start and speech-end events distinguish active speech from stalled interim transcriptions. Stopping recognition asks the browser to return the latest result. [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition), [MDN speechend](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/speechend_event)
- Voice agent turn detection and interruption are documented as separate session behaviors. CareerFlow uses its existing streamed AI backend with browser speech recognition and synthesis. [LiveKit turn handling](https://docs.livekit.io/agents/logic/turns/), [OpenAI voice activity detection](https://developers.openai.com/api/docs/guides/realtime-vad)
- The landing image is locally hosted and size-specific. Startup leaves auth, Firestore, PDF, and Markdown bundles to the flows that need them. [web.dev LCP guidance](https://web.dev/articles/optimize-lcp)
- Google sign-in uses Firebase’s existing provider and authorized domains, including localhost and the current Vercel domain. [Firebase Google sign-in](https://firebase.google.com/docs/auth/web/google-signin)

## Landing image

Built-in ImageGen produced the editorial photo. Web versions are stored as `public/career-coaching.webp` and `public/career-coaching-mobile.webp`.

> Use case: photorealistic-natural. Asset type: right-column hero photo for an original career coaching website. A thoughtful young South Asian woman with dark shoulder-length hair and a warm muted sage knit sweater sits at a light oak desk, preparing for a job interview out loud with a discreet wireless earbud, notebook open and laptop partly visible. Her expression is focused and quietly optimistic. A sunlit modern apartment workspace with diffuse afternoon light, pale cream walls and a subtle plant, color direction moss green, ivory and warm wood. Editorial portrait photography, believable skin and hands, natural texture, restrained cinematic grain, eye-level, medium-wide crop, subject near the middle of frame and ample margin around face. Landscape 4:3 composition suitable for desktop and mobile crop. No writing, graphics, visible logos or watermark.
