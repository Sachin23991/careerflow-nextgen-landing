# General answering in the DreamFlow Space

The structured assistant path generates answers for unfamiliar topics from the model. It receives the current request, recent conversation turns, and general instructions. It answers clear parts of a mixed request before asking about a remaining ambiguity. It keeps the model's hidden reasoning out of the chat stream.

The Space's existing endpoints and legacy request format are preserved. CareerFlow sends the structured request alongside the legacy query so it can talk to either version. The legacy Space can still impose its older format and search behavior until the update is deployed.

## Apply to the Space

The integration patch was checked against revision **7b3c68185cb3bc3a5da9e60c06efa6b115a24b60**. In a checkout of that Space, copy **general_assistant.py** into the root and copy [system-prompt.md](../model-training/system-prompt.md) to **assistant_prompt.md**. Check and apply **integration.patch** against the checkout, then deploy the three resulting source files and the updated requirements.

The structured path uses the Space's existing **GOOGLE_API_KEY** or **GEMINI_API_KEY** secret. It defaults to **gemini-3.5-flash-lite** and accepts a **DREAMFLOW_GENERAL_MODEL** override. If the preferred model is unavailable, it tries the model already configured in the Space. The key stays server-side. [Gemini streaming API](https://aistudio.google.com/api-reference/generate-content/stream-generate-content)

For requests that need sources, Gemini plans a focused search query and the server uses the Space's existing Tavily account. The server shows links for retrieved excerpts the answer actually cites. Other prompts skip web retrieval. The general path uses the chat history provided with the request and does not submit user messages as classifier training data.

## Teaching visuals and response timing

A request with **assistant.visual** set to **true** asks the model for a short explanation and a two-column Markdown table. Sancara renders stage descriptions as a walkthrough and comparable nonnegative numbers as a bar chart. The original table remains available for copying, history and export. Tree rerooting and labeled numerical inputs can also render directly from a user message.

The optional research step has a shared ten-second budget. Each configured model has twelve seconds to start returning visible text. An empty stream, timeout or transient provider error can switch to the fallback before the first displayed chunk. Once delivery starts, the response stays on that stream.

## Verify

~~~sh
python -B -m unittest discover -s dreamflow-space
npm run test:run
~~~

The backend tests use an HTTP test transport for Gemini and Tavily. After deploying, check that **/model-info** returns **general_assistant_protocol** with value **1** and send an unfamiliar question plus a follow-up through CareerFlow. Measure the deployed model on held-out prompts before drawing conclusions about answer quality or latency.
