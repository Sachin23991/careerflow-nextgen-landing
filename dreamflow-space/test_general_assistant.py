import asyncio
import json
import unittest
from unittest.mock import patch

import httpx

from general_assistant import (
    ConversationMessage, GeneralTurn, general_response, generation_payload, wants_research,
)


def provider_event(*texts, thoughts=()):
    parts = [{"text": text, "thought": True} for text in thoughts]
    parts.extend({"text": text} for text in texts)
    return {"candidates": [{"content": {"parts": parts}}]}


def sse(*events):
    body = "".join("data: " + json.dumps(event) + "\n\n" for event in events)
    return httpx.Response(200, content=body, headers={"Content-Type": "text/event-stream"})


async def take_text(response):
    try:
        return "".join([piece async for piece in response.body_iterator])
    finally:
        await response.background()


class PromptTests(unittest.TestCase):
    def test_one_sentence_overrides_default_format_and_repairs_without_list_instructions(self):
        turn = GeneralTurn(message="Compare A and B in one sentence.", one_sentence=True, format="Bullet points", draft="A table")
        guidance = generation_payload(turn)["systemInstruction"]["parts"][0]["text"]
        self.assertIn("one complete plain sentence", guidance)
        self.assertNotIn("Preferred format", guidance)
        self.assertNotIn("draft's list count", guidance)

    def test_diagram_data_stays_out_of_the_system_instruction(self):
        turn = GeneralTurn(message="Explain rerooting.", visual_context='{"edges":[[1,2],[1,3]]}')
        payload = generation_payload(turn)
        self.assertIn(turn.visual_context, payload["contents"][-1]["parts"][1]["text"])
        self.assertNotIn(turn.visual_context, payload["systemInstruction"]["parts"][0]["text"])

    def test_code_review_uses_user_code_even_after_misleading_advice(self):
        code = "def total(values):\n    result = 0\n    for x in values: result += x\n    return result"
        turn = GeneralTurn(
            message="What exactly went wrong?",
            history=[
                ConversationMessage(role="user", content=code),
                ConversationMessage(role="assistant", content="You forgot to initialize result."),
            ],
        )
        payload = generation_payload(turn)
        self.assertEqual(payload["contents"][0]["parts"][0]["text"], code)
        guidance = payload["systemInstruction"]["parts"][0]["text"]
        self.assertIn("proposed fix is not already present", guidance)
        self.assertIn("failing input or diagnostic", guidance)
        self.assertNotIn("forgot to initialize", guidance)

    def test_response_defaults_are_separate_from_the_user_message(self):
        turn = GeneralTurn(message="Explain recursion.", language="Hindi", format="Summary")
        payload = generation_payload(turn)
        guidance = payload["systemInstruction"]["parts"][0]["text"]
        self.assertIn("Default to Hindi", guidance)
        self.assertIn("Preferred format is Summary", guidance)
        self.assertEqual(payload["contents"][-1]["parts"][0]["text"], turn.message)

    def test_generic_prompt_keeps_context_and_separates_instructions(self):
        turn = GeneralTurn(
            message="Uh, what about the second concept? Also explain what a warranty is.",
            history=[
                ConversationMessage(role="user", content="Explain entropy and enthalpy."),
                ConversationMessage(role="assistant", content="Entropy describes multiplicity. Enthalpy is U + pV."),
            ],
            voice=True,
        )
        payload = generation_payload(turn)
        self.assertEqual([entry["role"] for entry in payload["contents"]], ["user", "model", "user"])
        self.assertEqual(payload["contents"][-1]["parts"][0]["text"], turn.message)
        guidance = payload["systemInstruction"]["parts"][0]["text"]
        self.assertIn("answering the clear parts", guidance)
        self.assertIn("short spoken answer", guidance)
        self.assertNotIn(turn.message, guidance)
        self.assertFalse(wants_research(turn.message))

    def test_research_ignores_casual_requests_and_respects_an_explicit_opt_out(self):
        self.assertFalse(wants_research("Give me beginner questions on SQL joins."))
        self.assertFalse(wants_research("Don't search the web. Explain what DNS does."))
        self.assertTrue(wants_research("give me problems from mutliple webpagfes regarding this topic"))
        self.assertTrue(wants_research("What is the latest release?"))


class BackendTests(unittest.IsolatedAsyncioTestCase):
    async def serve(self, turn, transport, **options):
        real_client = httpx.AsyncClient

        def client(**kwargs):
            return real_client(transport=httpx.MockTransport(transport), **kwargs)

        with patch.dict("os.environ", {"GOOGLE_API_KEY": "test-model-key", "DREAMFLOW_GENERAL_MODEL": "gemini-test"}):
            with patch("general_assistant.httpx.AsyncClient", side_effect=client):
                return await take_text(await general_response(turn, **options))

    async def test_streams_mixed_answers_without_retrieval_or_private_thought_text(self):
        seen = []

        def provider(request):
            seen.append(request)
            return sse(
                provider_event("1. How does moving the root affect distances?\n", thoughts=["Do not show this."]),
                provider_event("Did you mean sorting or password salting?"),
            )

        turn = GeneralTurn(message="Uh DSS rerooting questions, and what is salting in the syllabus?")
        answer = await self.serve(turn, provider, search_keys=("unused-search-key",))
        self.assertIn("moving the root", answer)
        self.assertIn("Did you mean", answer)
        self.assertNotIn("Do not show", answer)
        self.assertEqual(len(seen), 1)
        self.assertTrue(seen[0].url.path.endswith(":streamGenerateContent"))
        self.assertEqual(seen[0].headers["x-goog-api-key"], "test-model-key")

    async def test_research_uses_a_model_planned_query_and_cites_only_used_sources(self):
        def provider(request):
            body = json.loads(request.content)
            if request.url.path.endswith(":generateContent"):
                self.assertIn("interval scheduling", request.content.decode())
                return httpx.Response(200, json=provider_event("interval scheduling CSES Movie Festival"))
            if request.url.host == "api.tavily.com":
                self.assertEqual(body["query"], "interval scheduling CSES Movie Festival")
                self.assertEqual(request.headers["Authorization"], "Bearer test-search-key")
                self.assertNotIn("x-goog-api-key", request.headers)
                return httpx.Response(200, json={"results": [
                    {"url": "https://cses.fi/problemset/task/1629/", "title": "Movie Festival", "content": "Select a schedule without overlap.", "score": .94},
                    {"url": "https://example.com/other", "title": "Unused", "content": "An uncited excerpt.", "score": .65},
                    {"url": "https://example.com/noise", "title": "Noise", "content": "Financial accounts.", "score": .12},
                ]})
            self.assertNotIn(b"Financial accounts", request.content)
            self.assertNotIn(b"https://example.com", request.content)
            return sse(provider_event("Try Movie Festival. Which times determine compatibility? [1]"))

        turn = GeneralTurn(
            message="Give me some examples from multiple webpages on this topic.",
            history=[ConversationMessage(role="user", content="I want to practice interval scheduling.")],
        )
        answer = await self.serve(turn, provider, search_keys=("test-search-key",))
        self.assertIn("https://cses.fi/problemset/task/1629/", answer)
        self.assertNotIn("example.com", answer)

    async def test_slow_or_empty_model_falls_back_before_the_first_visible_chunk(self):
        for slow in (True, False):
            async def provider(request):
                if "/gemini-test:" in request.url.path:
                    if slow:
                        await asyncio.sleep(1)
                    return sse(provider_event(thoughts=["Private"]))
                return sse(provider_event("First"), provider_event(" second"))

            with patch("general_assistant.FIRST_CHUNK_BUDGET", 0.05):
                answer = await self.serve(GeneralTurn(message="Teach me"), provider, fallback_model="other")
                self.assertEqual(answer, "First second")

    async def test_visual_lesson_requests_a_table_without_extra_provider_calls(self):
        def provider(request):
            guidance = json.loads(request.content)["systemInstruction"]["parts"][0]["text"]
            self.assertIn("two-column Markdown table", guidance)
            return sse(provider_event("|Stage|Effect|\\n|---|---|"))

        answer = await self.serve(GeneralTurn(message="Explain evaporation", visual=True), provider)
        self.assertIn("|Stage|Effect|", answer)

    async def test_falls_back_to_the_spaces_existing_model_when_candidate_is_unavailable(self):
        models = []

        def provider(request):
            models.append(request.url.path)
            if "/gemini-test:" in request.url.path:
                return httpx.Response(404, json={"error": "model unavailable"})
            return sse(provider_event("The existing model answered."))

        answer = await self.serve(GeneralTurn(message="Explain the tides."), provider, fallback_model="gemini-existing")
        self.assertEqual(answer, "The existing model answered.")
        self.assertEqual(len(models), 2)
        self.assertIn("/gemini-existing:", models[-1])


if __name__ == "__main__":
    unittest.main()
