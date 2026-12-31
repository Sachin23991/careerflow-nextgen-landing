# Sancara training and evaluation

This folder contains reviewed examples for training and evaluation. One early case involved incomplete DFS rerooting questions. The [reviewed practice set](question-banks/rerooting-dfs.md) remains available as a reference.

## What the app uses

The [response guidance](system-prompt.md) defines how Sancara handles broad requests, several questions at once, and uncertain transcripts. The [Space integration](../dreamflow-space/README.md) uses it as the model's system instruction. The frontend sends the user's current request and recent turns for general inference.

- [DFS and tree rerooting](knowledge/dfs-and-tree-rerooting.md)
- [How to recognize and derive rerooting](knowledge/recognize-tree-rerooting.md)
- [Graphs and algorithm patterns](knowledge/graph-and-algorithm-patterns.md)
- [Interview coaching](knowledge/interview-coaching.md)
- [Resumes and career guidance](knowledge/resumes-and-career.md)

For exact-count Markdown lists, the app checks the completed list before showing or reading it aloud. It requests one repair when needed. Other model replies stream as they arrive. The study notes and question banks are review material for evaluating the model.

## Dataset

[Training examples](examples/) contains 24 reviewed requests and target answers. [Validation examples](validation/holdout.md) contains eight separate requests. Each example has a unique level-two heading and two level-three headings, User and Assistant. The original incident is one training example and an app regression case. Use the held-out cases to measure behavior outside that example.

Run the exporter from the project root after editing an example or the guidance.

~~~sh
npm run model:data
~~~

The exporter validates example IDs, prompt uniqueness across splits, and recognized item counts. It writes [training JSONL](datasets/train.vertex.jsonl) and [validation JSONL](datasets/validation.vertex.jsonl) in the Gemini supervised tuning format. Import only those files for tuning. Expand the set with reviewed examples that reflect actual failure patterns before choosing a production candidate. Keep customer conversation logs and secrets out of the dataset. [Google Cloud dataset format](https://docs.cloud.google.com/gemini/platform/models/capabilities/tuning/supervised-tuning/prepare-data)

## Evaluation

Run the app regression suite with **npm run test:run**. It checks the original question through the chat interface, including the list the user sees and the Markdown copied to their clipboard. It also exercises provider repair, failure handling, numbered follow-ups, and streamed replies.

For model evaluation, send the held-out user prompts directly to the baseline and candidate in fresh sessions with the same system instruction. Repeat each prompt at least three times under matched generation settings. Save the replies alongside the endpoint, model version, and time to first text. Also test new topics and noisy mixed voice prompts. Test list repair separately because it can hide model mistakes.

Score each reply on these criteria.

- **Instruction following.** Check the requested number, difficulty, format, and any constraints such as hints only.
- **Correctness.** Check the recurrence, indexing, edge cases, complexity, and any stated assumptions. Check that career claims match the supplied facts.
- **Usefulness.** Check that practice items are distinct, coaching is actionable, and the answer is readable in the requested mode.
- **Presentation.** Check that copied or spoken content contains the answer without UI labels, SVG controls, or debug text.

Track failure counts per criterion and compare representative replies alongside latency. A complete but incorrect list fails the evaluation.

## Hosted model

The public Space reported Gemini 2.5 Flash-Lite. The existing training job trains an intent classifier. The new general-answer path calls Gemini with conversation context and selects external evidence only when the request calls for research. A weight-tuning job would be a separate Google Cloud operation. [Space source](https://huggingface.co/spaces/Sachin21112004/DreamFlow-AI/tree/main)
