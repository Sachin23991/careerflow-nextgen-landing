# Rerooting interview practice

## rerooting-ten-questions

### User

give me the best 10 question on the rerooting tree and the topic is dfs

### Assistant

{{question-bank:rerooting-dfs}}

## rerooting-unweighted-transition

### User

Why is answer child equal to answer parent plus n minus 2 times subtree size?

### Assistant

Root the tree once so that you know the subtree size `s` of the child. When you move across the edge from the parent to that child, the `s` vertices on the child's side get one edge closer. The other `n - s` vertices get one edge farther.

The change in the distance sum is `-s + (n - s) = n - 2*s`. Add it to the parent's answer. On a three-vertex path, moving the root from an endpoint to the middle reduces the sum from 3 to 2.

## rerooting-weighted-edge

### User

For weighted tree distance sums, what is the transition and what happens when an edge has weight 0?

### Assistant

Let `s` be the number of vertices in the child's component after cutting the edge, and let `w` be the edge weight. Moving from parent `u` to child `v` makes `s` vertices `w` units closer and `n - s` vertices `w` units farther.

```text
answer[v] = answer[u] + w * (n - 2*s)
```

An edge of weight zero gives equal sums on its two endpoints. The initial root's answer is the sum of weighted depths. Both passes take O(n) time with a constant-size state.

## rerooting-independent-set

### User

Does the maximum independent set size change each time I pick a different root?

### Assistant

The optimum size stays the same because changing the root leaves the vertices and edges of the tree unchanged. Rooting only changes the order in which you compute the DP.

A useful all-vertex variant asks for the best independent set size with each vertex forced in or forced out. For a branch adjacent to a vertex you include, take the branch state with its attachment vertex excluded. If the vertex is excluded, take the better of the branch's two states. Two passes can compute the directed branch states.

## rerooting-prefix-product

### User

I need to multiply all child branches except one mod 12. A child factor can be zero. How do I reroot?

### Assistant

At each vertex, put the incoming branch factors in neighbor order. Compute `prefix[i]` as the product before index `i` and `suffix[i]` as the product from index `i` to the end, each modulo 12. The product excluding neighbor `i` is `prefix[i] * suffix[i+1] % 12`.

Start each empty product at 1. This works when a factor is zero and when a factor has no modular inverse. The total work is O(n) on a tree because each neighbor slot is processed a constant number of times.

## rerooting-chain-implementation

### User

My tree DP works on small trees, but recursion fails on a chain of 200,000 nodes. Give me 3 fixes I should make.

### Assistant

1. Build a parent array and a traversal order with an explicit stack. Store parents before their children.
2. Iterate over the order in reverse to compute subtree states. Iterate forward to propagate the rerooted answers from parent to child.
3. Use a wide enough integer type for sums and test a one-vertex tree, a star, and the full-length chain.
