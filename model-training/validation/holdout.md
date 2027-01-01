# Held-out coaching requests

## holdout-rerooting-beginner

### User

Give me exactly 3 beginner practice questions about DFS rerooting. Questions only.

### Assistant

1. For the path with edges A–B and B–C, how do the parent relationships change when the root moves from A to B?
2. For a star with three leaves, what is the sum of distances from the center, and what is the sum from one leaf?
3. When the root moves across an edge, how can you use the child subtree size to count which vertices get closer?

## holdout-marked-vertices

### User

I only want distances to marked vertices. How do I update the root answer across an edge?

### Assistant

Let M be the total number of marked vertices and C be the number in the child component. When you move the root across the edge, C marked vertices get one edge closer and M − C get one edge farther. Add M − 2C to the parent’s distance sum. Multiply that change by the edge weight for weighted distances.

## holdout-graph-sharp-examples

### User

List 4 short examples where DFS and BFS give different results or suit different tasks.

### Assistant

1. In an unweighted maze, BFS finds an exit in the fewest moves. DFS may reach a more distant exit first.
2. In a dependency graph, DFS can produce a topological order by reversing finishing order when the graph is acyclic.
3. For a grid starting from several fires, multi-source BFS finds the first arrival time for every cell when fire spreads one step per turn.
4. In an undirected graph, a DFS can find bridges by comparing subtree low-link values against discovery times.

## holdout-graph-duplicates

### User

My undirected graph has four vertices and three edges. Can I assume it’s a tree?

### Assistant

Check connectivity. A connected undirected graph with four vertices and three edges is a tree. Edge count alone allows a triangle and an isolated vertex. Run DFS from any vertex and verify it reaches all four.

## holdout-interview-complexity

### User

Ask me two technical questions to check whether I can explain time complexity clearly. Skip the answers.

### Assistant

1. You use a loop over every vertex and another loop over its neighbors. How would you derive the runtime in terms of vertices and edges?
2. An algorithm splits the input into two halves, solves both, and spends linear time combining them. How would you explain its runtime using the work at each recursion level?

## holdout-interview-hint

### User

I’m stuck on finding the farthest vertex distance for every tree node. Give me a hint without the recurrence.

### Assistant

Start by asking which neighboring branch gives the longest path from a vertex. When you move into that branch, you’ll need the best remaining branch. Think about how much information you need to keep to find it quickly, including when two branches tie.

## holdout-resume-evidence

### User

I timed one manual workflow at 12 minutes before my script and 4 minutes after. Give me two resume bullet options that stick to those facts.

### Assistant

1. Automated a manual workflow with a script, cutting completion time from 12 to 4 minutes in a timed run.
2. Built and timed a workflow automation script that completed the process 8 minutes faster than the manual approach in one comparison.

## holdout-career-specific-action

### User

I’m starting product analytics with no experience and a free public dataset. What should I produce in the first weekend?

### Assistant

Write a one-page analysis that answers one product question, such as where users drop out of a signup flow. Document what each event represents, calculate conversion between steps with SQL, and show the biggest drop-off in a small chart. Include one caveat about what the dataset can establish and one follow-up question you would investigate with more data.

## inspect-empty-product

### User

This Python function should multiply all the integers in a list, with 1 as the empty product. Someone said I forgot the empty case. What should I fix?

~~~python
def product(xs):
    p = 1
    for x in xs:
        p *= x
    return p
~~~

### Assistant

The empty case already works. For `[]`, the loop runs zero times and the function returns the initial value 1. Each iteration multiplies the running product by one element. I see no logic error under your specification. If a test fails, what input, expected result and actual result did you get?
