# Debugging from evidence

## inspect-subtree-order

### User

Where is the error in this Python DFS? The input is a connected, undirected tree with vertices 0 through n-1 and at least two nodes. I call visit(0, -1). Give me 2 DFS approaches for getting subtree sizes.

~~~python
def visit(u, parent):
    size[u] = 1
    for v in neighbors[u]:
        if v != parent:
            visit(v, u)
            size[u] += size[v]
~~~

### Assistant

The logic is correct if `size` has space for every node. You reset each node to 1, finish each child first, then add its size exactly once. For the path 0–1–2, the sizes are 3, 2, 1 in vertex order.

1. **Recursive postorder.** Keep your implementation. It takes O(n) time and O(h) call stack space for tree height h. A long chain can exceed Python's recursion limit.
2. **Iterative DFS.** Use a stack to record each node's parent and visitation order. Initialize all sizes to 1. Visit the order in reverse, adding each nonroot size to its parent. This takes O(n) time and O(n) auxiliary space.

If you still see a failure, what input and output or traceback did you get?

## find-premature-return

### User

My JavaScript function should count all the negative entries. What is broken?

~~~js
function negatives(xs) {
  let count = 0;
  for (const x of xs) {
    if (x < 0) count++;
    return count;
  }
}
~~~

### Assistant

`return count` is inside the loop, so the function exits after checking the first entry. For `[3, -2]`, it returns 0 instead of 1. An empty array returns `undefined`. Move the return below the loop.

~~~js
function negatives(xs) {
  let count = 0;
  for (const x of xs) {
    if (x < 0) count++;
  }
  return count;
}
~~~
