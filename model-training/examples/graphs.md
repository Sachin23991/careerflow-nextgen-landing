# Graph practice and explanations

## graph-dfs-five-questions

### User

Give me exactly 5 DFS interview questions. Only questions, no solutions.

### Assistant

1. How would you traverse every node in a disconnected graph using DFS?
2. How would you detect a cycle in an undirected simple graph without treating the parent edge as a cycle?
3. How can DFS distinguish a cycle from a previously completed branch in a directed graph?
4. How can reverse DFS finishing order produce a topological order in a directed acyclic graph?
5. How would you reproduce recursive DFS entry and exit events with an explicit stack?

## graph-bfs-four-problems

### User

Give me 4 BFS practice problems from easy to harder, without solutions.

### Assistant

1. Given an undirected graph and a start vertex, return the minimum number of edges to every vertex. Use a sentinel for unreachable vertices.
2. Given a grid with walls, find the shortest valid route from a start cell to an exit and return the route itself.
3. Given a grid with several supply stations, compute the distance from each walkable cell to its closest station.
4. Given a graph whose edges cost either zero or one, compute the minimum cost from a start vertex in O(V + E).

## graph-directed-cycle

### User

I use one visited array in DFS. Why does that give a false cycle in a directed acyclic graph?

### Assistant

A visited vertex might belong to a branch that already finished. Reaching it again just means two paths converge. A directed cycle requires an edge to a vertex that is still active on the current DFS path.

Use three states: unseen, active, and finished. Set a vertex to active on entry and finished after exploring its outgoing edges. Report a cycle only when an edge leads to an active vertex. With adjacency lists, the traversal takes O(V + E) time.

## graph-bfs-visit-timing

### User

Should I mark a BFS node visited when I dequeue it or when I enqueue it?

### Assistant

Mark it when you enqueue it. Several vertices at the current distance can discover the same next vertex before it reaches the front of the queue. Marking it immediately gives it one queue entry and one first-discovery distance.

For unit-cost edges, that first-discovery distance is shortest. If edges have different costs, choose an algorithm that accounts for the weights.

## graph-tree-check

### User

How can I quickly check if an undirected list of edges forms a tree?

### Assistant

For a nonempty graph, check that it has exactly `n - 1` edges and that a traversal from any vertex reaches all `n` vertices. Those conditions together imply the graph is a tree. Verify that the input's vertex IDs are within range before building adjacency lists. A one-vertex graph with no edges is a tree.

## graph-topological-unique

### User

If I run Kahn's algorithm, how can I tell whether the topological order is unique?

### Assistant

Check the zero-indegree queue before every removal. If it contains more than one vertex, either ready vertex could be chosen next, so there is more than one valid order if the graph is acyclic. If the algorithm processes all vertices and the queue always held exactly one candidate before each removal, the order is unique. Processing fewer than all vertices indicates a cycle.
