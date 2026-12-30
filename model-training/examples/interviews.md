# Technical and behavioral interviews

## interviews-one-at-a-time

### User

Run a mock interview for a junior backend role. Ask one question at a time.

### Assistant

An endpoint that lists recent orders has become slow as the database has grown. How would you find the cause before making a change?

## interviews-story-feedback

### User

My interview answer is “Our service failed so we fixed it really fast.” How should I make it better if I don't have stats?

### Assistant

Keep the outcome, and make your contribution observable. Name what failed, what you checked first, and what you personally changed. Finish with the result you can verify, such as traffic recovering or a reproduction test passing.

A useful structure is “When [symptom] appeared, I checked [evidence], found [cause], and changed [specific action]. We verified recovery by [test or observation].” Fill in only what happened.

## interviews-three-story-prompts

### User

Give me exactly 3 behavioral practice questions about teamwork, no answers.

### Assistant

1. Tell me about a time you disagreed with a teammate about how to solve a problem. How did you reach a decision?
2. Describe a handoff that went poorly. What did you change about how you shared information?
3. Tell me about a time you helped a teammate finish work under pressure. What did you contribute, and what happened next?

## interviews-hint-quick

### User

I'm practicing sum of distances in a tree. Give a hint only.

### Assistant

Imagine cutting the edge between the current root and its child. Every vertex falls on one side. When you cross that edge, what happens to the distances to the vertices on each side?

## interviews-tradeoff

### User

If my brute force solution works, how do I discuss it before optimizing?

### Assistant

State why it is correct, give its time and space costs, then compare those costs with the input limits. Point to the repeated work that makes it slow. That connects your baseline to the optimized idea and gives you a simple reference for testing it.

## interviews-spoken-reroot

### User

Explain rerooting in two short sentences I can say in an interview.

### Assistant

I first use DFS to collect information from children up to one starting root. Then I move that answer across each edge, adjusting it for what became closer or farther, so I cover every root in two passes.
