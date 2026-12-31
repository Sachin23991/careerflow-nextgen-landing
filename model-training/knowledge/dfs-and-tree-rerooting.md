# DFS and rerooting on trees

## Identify the problem

Rerooting computes an answer for every root, or an answer subject to a condition at each vertex, without running a full DFS from every vertex. Use it when a result for one side of an edge can be summarized and combined with the result for the other side.

On a connected undirected tree, choose one initial root. Each non-root vertex has one parent. Skipping the parent prevents a DFS from walking back up the same edge. On a general graph with cycles, also track visited vertices. Rerooting recurrences that use two independent components across an edge rely on the input being a tree.

## Two passes

1. Build an order with parents before children. Traverse the reverse order to compute subtree sizes, sums, or other states.
2. Traverse the forward order to carry information from the parent side into each child. Use the part of the parent's state that excludes the target child branch.
3. Iterative traversal avoids recursion-stack failures on long chains. A single vertex has no edges and usually supplies the identity or the vertex's own contribution.

## Sum of distances

For an unweighted tree, let `size[v]` include `v` and all its descendants under the initial root. Let `ans[r]` be the sum of distances from `r` to every vertex. Compute `ans[0]` by adding initial depths.

Moving the root across an edge from parent `u` to child `v` makes `size[v]` vertices one edge closer and the other `n - size[v]` vertices one edge farther.

```text
ans[v] = ans[u] + n - 2 * size[v]
```

For an edge of weight `w`, multiply the change by `w`. For a weighted sum over vertices, replace `n` and `size[v]` with total vertex weight and child-component weight. Use a numeric type wide enough for the maximum distance sum. On a three-vertex path, the unweighted sums are `[3, 2, 3]`. For a tree with up to 200,000 vertices, the ordinary path distance sum can exceed a signed 32-bit integer.

### Distances to marked vertices

Let `M` be the total marked count and `C` the number of marked vertices on the child's side of the edge. The first DFS computes child-side marked counts and the sum of depths of marked vertices from the initial root. Crossing the edge toward the child makes the `C` marked vertices on its side closer and the remaining `M - C` farther. Add `M - 2*C` to the parent's sum for a unit-weight edge, or multiply that change by the edge weight. This update depends on both sides of the edge. The child itself may be unmarked.

## Excluding one neighbor

For additive contributions, subtract the child contribution before sending the updated state. For an associative merge that has no inverse, build prefix and suffix merged values for each vertex's neighbor list. Merge the prefix before a neighbor with the suffix after it. This preserves order for a merge that is associative but not commutative.

For maximum-distance queries, keep the two largest choices together with their branch IDs. Equal values can come from different branches. Removing one branch must keep any equally large value from a different branch.

For connected induced subsets containing a vertex of a tree, each adjacent component contributes a choice of selecting no vertices or a connected subset that attaches through that neighbor. A directed message is the product of those choices over all other adjacent components. A prefix/suffix product works modulo a composite number without modular division.

## Complexity and traps

With a constant-size state and a constant-cost merge, both passes together take O(n) time and O(n) space because the sum of degrees is 2(n - 1). A merge that copies large lists or recomputes all sibling branches for each child can break this bound. Compare answers against brute force on small random trees, a path, a star, and a one-vertex tree.

The ordinary maximum independent set size is a property of the tree and does not change when you relabel the root. A meaningful all-vertex variant asks for the best size with each vertex forced in or forced out.
