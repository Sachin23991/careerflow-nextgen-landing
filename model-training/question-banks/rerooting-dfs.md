# Rerooting trees with DFS

1. **Subtree sizes.** Root an undirected tree at node 0. Compute the number of vertices in every subtree, including its root, using a single postorder DFS. What should the DFS return at a leaf?
2. **Root distance sum.** In an unweighted tree, calculate the sum of distances from node 0 to every vertex. Show how preorder DFS depths or postorder subtree contributions can produce the same answer.
3. **Rerooting by hand.** A tree has edges `0–1`, `1–2`, and `1–3`. Start at node 0. Compute all four distance sums by moving the root along edges. Why does the change across `0–1` have the opposite sign from the change across `1–2`?
4. **All distance sums on a large tree.** Return the sum of distances from every vertex to all other vertices for `n ≤ 200,000`. Derive the parent-to-child transition and implement both passes without recursion.
5. **Weighted edges.** Each tree edge has a nonnegative weight. Return the sum of weighted distances from every vertex in O(n). Which part of the unweighted rerooting transition changes?
6. **Farthest vertex by branch.** Return the maximum distance from every vertex to any other vertex in an unweighted tree with at least two vertices. How can you exclude the child's branch in O(1) when two branches give equally large distances?
7. **Marked vertices.** Some vertices are marked. For every root, compute the sum of distances to only the marked vertices. What should each DFS pass track, and what should the result be if none are marked?
8. **Highest-weight connected choice.** Each vertex carries a signed score. For every vertex, find the largest total score of any connected vertex set containing it. How can a directed edge message express which neighboring branches help?
9. **Forced states in independent sets.** For each vertex, return the maximum independent-set size with that vertex forced in and with it forced out. What state should move across an edge in each direction?
10. **Connected subsets under a composite modulus.** Count connected induced vertex subsets containing each vertex modulo an arbitrary integer greater than 1. Design a rerooting approach using O(n) modular operations and prefix and suffix products, including cases where a factor is zero modulo the modulus.
