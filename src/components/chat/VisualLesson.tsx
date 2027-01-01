import { useEffect, useState } from "react";
import { ArrowRight, ChartColumn, ChevronLeft, ChevronRight, GitFork, Layers3, Pause, Play, RotateCcw } from "lucide-react";
import { distanceRows, rootTree, type Lesson } from "../../services/visualLesson";
import "./visualLesson.css";

function TreeView({ lesson }: { lesson: Extract<Lesson, { kind: "tree" }> }) {
  const start = lesson.edges[0][0];
  const [root, setRoot] = useState(start);
  const [change, setChange] = useState("");
  const tree = rootTree(lesson.edges, root)!;
  const { nodes, rows } = distanceRows(lesson.edges);
  const width = Math.max(260, ...tree.levels.map((level) => level.length * 58));
  const height = tree.levels.length * 62;
  const positions = new Map<string, { x: number; y: number }>();
  tree.levels.forEach((level, depth) => {
    level.forEach((id, i) => positions.set(id, {
      x: width * (i + 0.5) / level.length, y: 31 + depth * 62,
    }));
  });

  function move(id: string) {
    if (id === root) return;
    const size = tree.sizes.get(id)!;
    if (tree.distances.get(id) === 1) {
      const rest = positions.size - size;
      setChange(root + " → " + id + " · " + size + " closer, " + rest + " farther. " +
        tree.sum + " − " + size + " + " + rest + " = " + (tree.sum - size + rest));
    } else {
      setChange("Moved from " + root + " to " + id + ". Count the edges from the new root to each node.");
    }
    setRoot(id);
  }

  return (
    <section className="lesson" aria-label="Interactive tree rerooting">
      <header><GitFork size={18} /><h3>{lesson.example ? "Tree rerooting · example" : "Reroot your tree"}</h3>
        <button type="button" aria-label="Reset root" onClick={() => { setRoot(start); setChange(""); }}><RotateCcw size={16} /></button>
      </header>
      <div className="tree-scroll">
        <div className="tree-stage" style={{ minWidth: width, height }}>
          <svg viewBox={"0 0 " + width + " " + height} preserveAspectRatio="none" aria-hidden="true">
            {lesson.edges.map(([a, b]) => {
              const from = positions.get(a)!;
              const to = positions.get(b)!;
              return <path key={a + "-" + b} d={"M " + from.x + " " + from.y + " L " + to.x + " " + to.y}
                className={a === root || b === root ? "tree-near" : ""} vectorEffect="non-scaling-stroke" />;
            })}
          </svg>
          {Array.from(positions, ([id, point]) => (
            <button type="button" key={id} aria-pressed={id === root} onClick={() => move(id)}
              aria-label={"Root at " + id + ", distance " + tree.distances.get(id)}
              style={{ left: point.x / width * 100 + "%", top: point.y }}>
              {id}<small aria-hidden="true">{tree.distances.get(id)}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="tree-result" aria-live="polite">
        <strong>Root {root} · Sum of distances {tree.sum}</strong>
        <p>{change || "Choose a child to move the root one edge. The small numbers show distances from the root."}</p>
      </div>
      <details className="tree-check">
        <summary>Check distances for every root</summary>
        <div tabIndex={0}>
          <table aria-label="Distances in edges from each root">
            <thead><tr><th scope="col">Root</th>{nodes.map((id) => <th scope="col" key={id}>{id}</th>)}<th scope="col">Sum</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.root} data-active={row.root === root || undefined}>
                  <th scope="row"><button type="button" aria-label={"Select root " + row.root} onClick={() => move(row.root)}>{row.root}</button></th>
                  {row.distances.map((distance, index) => <td key={nodes[index]}>{distance}</td>)}
                  <td><strong>{row.sum}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}

function Diagram({ lesson }: { lesson: Exclude<Lesson, { kind: "tree" }> }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = lesson.items.length - 1;
  const maximum = lesson.kind === "chart" ? Math.max(...lesson.items.map((item) => item.value)) : 0;

  useEffect(() => {
    if (!playing) return;
    if (index === last) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => setIndex(index + 1), 3400);
    return () => clearTimeout(timer);
  }, [playing, index, last]);

  function select(next: number) {
    setIndex(next);
    setPlaying(false);
  }

  return (
    <section className="lesson" aria-label="Interactive explanation">
      <header>
        {lesson.kind === "chart" ? <ChartColumn size={18} /> : <Layers3 size={18} />}
        <h3>{lesson.kind === "chart" ? lesson.title : "Step by step"}</h3>
        <button type="button" aria-label={playing ? "Pause walkthrough" : "Play walkthrough"} onClick={() => {
          if (index === last) setIndex(0);
          setPlaying(!playing);
        }}>{playing ? <Pause size={17} /> : <Play size={17} />}</button>
      </header>
      {lesson.kind === "chart" ? (
        <div className="lesson-bars">
          {lesson.items.map(({ label, display, value }, i) => (
            <button type="button" key={i} aria-pressed={index === i} onClick={() => select(i)}>
              <span dir="auto">{label}</span>
              <span className="lesson-track"><span style={{ width: (maximum ? value / maximum * 100 : 0) + "%" }} /></span>
              <strong>{display}</strong>
            </button>
          ))}
        </div>
      ) : (
        <div className="lesson-flow">
          {lesson.items.map(({ label }, i) => (
            <div key={i}>
              {i > 0 && <ArrowRight aria-hidden="true" size={15} />}
              <button type="button" aria-pressed={index === i} onClick={() => select(i)} dir="auto">{label}</button>
            </div>
          ))}
        </div>
      )}
      <div className="lesson-detail" aria-live="polite" aria-atomic="true">
        <p key={index} dir="auto"><strong>{lesson.items[index].label}</strong>{" "}
          {lesson.kind === "chart" ? lesson.items[index].display : lesson.items[index].detail}
        </p>
      </div>
      <footer>
        <button type="button" disabled={index === 0} onClick={() => select(index - 1)} aria-label="Previous step"><ChevronLeft size={18} /></button>
        <progress value={index + 1} max={last + 1} aria-label="Walkthrough progress" />
        <span>{index + 1} / {last + 1}</span>
        <button type="button" disabled={index === last} onClick={() => select(index + 1)} aria-label="Next step"><ChevronRight size={18} /></button>
      </footer>
    </section>
  );
}

export default function VisualLesson({ lesson }: { lesson: Lesson }) {
  return lesson.kind === "tree" ? <TreeView lesson={lesson} /> : <Diagram lesson={lesson} />;
}
