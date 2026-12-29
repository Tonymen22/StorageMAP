import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import { scenario } from "../src/providers/scenario";
import { analyze } from "../src/engine/analyze";
import { clearFilters, compare, explore } from "../src/engine/explore";
import { TreeMap } from "../src/visualizations/TreeMap";
import { EntryList } from "../src/ui/EntryList";
import "../src/ui/style.css";
const output = document.getElementById("output")!;
const host = document.getElementById("host")!;
const frame = () => new Promise(requestAnimationFrame);
const root = createRoot(host);
const noop = () => undefined;

async function measure(count: number) {
  const start = performance.now();
  const drive = scenario(count);
  const generated = performance.now();
  const { nodes, root: folder } = analyze(drive);
  const { positive, total, rows } = explore(nodes, folder, clearFilters);
  rows.sort(compare("Size ↓"));
  const analyzed = performance.now();
  flushSync(() => root.render(<EntryList rows={rows} activate={noop} />));
  host.getBoundingClientRect();
  const listed = performance.now();
  if (host.querySelectorAll(".row[data-index]").length !== 40)
    throw Error("Unexpected row count");
  flushSync(() => root.render(null));
  await frame();
  const before = performance.now();
  flushSync(() =>
    root.render(
      <TreeMap
        positive={positive}
        total={total}
        activate={noop}
        showList={noop}
      />,
    ),
  );
  // Include ResizeObserver, React commit and the next animation frame.
  do {
    await frame();
  } while (!host.querySelector(".tile"));
  host.getBoundingClientRect();
  const mapped = performance.now();
  if (host.querySelectorAll(".tile").length !== 150)
    throw Error("Unexpected tile count");
  flushSync(() => root.render(null));
  return [
    generated - start,
    analyzed - generated,
    listed - analyzed,
    mapped - before,
  ].map((n) => Number(n.toFixed(2)));
}
async function run() {
  await measure(1000);
  output.textContent +=
    "\nEntries | Generate, analyze + sort, list, treemap (ms)";
  for (const count of [1000, 10000, 100000]) {
    const samples: number[][] = [];
    for (let i = 0; i < 5; i++) samples.push(await measure(count));
    const median = samples[0].map(
      (_, i) => samples.map((row) => row[i]).sort((a, b) => a - b)[2],
    );
    output.textContent +=
      "\n" +
      count +
      " | " +
      JSON.stringify(median) +
      "\n" +
      JSON.stringify(samples);
  }
  output.textContent += "\nDone";
}
void run();
