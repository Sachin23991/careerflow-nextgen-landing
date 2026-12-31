# Recognize and derive DFS rerooting

Look for a tree problem that asks for an answer **from every vertex**, or for the best choice among all possible roots. If you can solve it for one root but repeating that DFS would cost O(n²), try moving the root across just one edge.

1. **Solve one root first.** Pick any vertex. Write down what your first DFS returns from each subtree, such as its size, longest path, or a score.
2. **Cut an edge on paper.** For adjacent roots u and v, label the two components made by removing their edge. Ask what the answer gains, loses, or must exclude when the root moves from u to v.
3. **Choose a way to combine the branches.** For a sum, look for a quantity you can add or subtract. For a maximum, keep the best alternatives from different branches. For a product with no safe division, try prefix and suffix products.
4. **Do the second DFS.** Move the root from each parent to each child using that local update. Check your answers against a fresh DFS from each vertex on a tiny path and star.

Try the path 0–1–2–3. The distance sum from 0 is 6. When the root moves to 1, three vertices get one step closer and one gets a step farther, so the new sum is 4. Use the same reasoning to predict the sums from 2 and 3 before writing code.
