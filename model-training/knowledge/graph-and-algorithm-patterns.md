

# Graph and algorithm interview patterns

- DFS uses a stack or the call stack. Use it for reachability, components, postorder dependencies, and tree states. With adjacency lists, a traversal of the whole graph takes O(V + E) time. Traversing just one component visits only reachable vertices and edges.
- BFS uses a queue. In a graph with unit edge costs, first discovery gives the shortest distance in edges. Mark a vertex when enqueuing it. Initialize all starting vertices at distance zero for multi-source BFS. For edge weights of zero or one, use 0-1 BFS rather than treating all edges as equal.
- A directed cycle appears as an edge to a vertex still on the current DFS stack. For an undirected simple graph, a visited neighbor other than the parent indicates a cycle. For a multigraph, track the incoming edge ID so that parallel edges to the parent can be detected correctly.
- A topological order exists only for a directed acyclic graph. With Kahn's algorithm, keep reducing indegrees from zero-indegree vertices. Processing fewer than V vertices means a cycle prevents a complete order.
- For a tree traversal answer, show what the state means at the moment it is computed. Prefix arrays, top-two branch values, and a reverse discovery order often remove repeated work.
- For a coding-problem list, give each item a real task. Include constraints when a particular technique is required, and avoid invented problem URLs.
- If the user asks for questions only, omit solutions and unsolicited hints. If they ask for hints, give one per problem where appropriate. Refer to existing numbering when the user asks about a previous item.
