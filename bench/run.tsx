import { newWorker, type Reply } from "../src/workers/protocol";
import { buffers } from "../src/engine/intelligence";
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
  const startSearch = performance.now();
  const result = explore(nodes, folder, { ...clearFilters, name: "Sample 99" });
  const searched = performance.now();
  if (!result.rows.length) throw Error("No search results");
  const heap = (
    performance as Performance & { memory?: { usedJSHeapSize: number } }
  ).memory?.usedJSHeapSize;
  return [
    generated - start,
    analyzed - generated,
    listed - analyzed,
    mapped - before,
    searched - startSearch,
    heap ? heap / 1048576 : -1,
  ].map((n) => Number(n.toFixed(2)));
}
async function run() {
  await measure(1000);
  output.textContent +=
    "\nEntries | Generate, analyze + sort, list, treemap, search (ms), JS heap (MiB)";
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
  await workerBench();
  output.textContent += "\nDone";
}
void run();

function workerTrial(count: number, profile: "nested" | "wide") {
  return new Promise<number[]>((resolve, reject) => {
    const worker = newWorker();
    let previous = performance.now(),
      lag = 0;
    const tick = () => {
      const now = performance.now();
      lag = Math.max(lag, now - previous - 10);
      previous = now;
    };
    const timer = setInterval(tick, 10);
    function stop() {
      clearInterval(timer);
      worker.terminate();
    }
    worker.onerror = () => {
      stop();
      reject(Error("Worker failed"));
    };
    worker.onmessage = ({ data }: MessageEvent<Reply>) => {
      if (data.stage === "Error") {
        stop();
        reject(Error("Analysis failed"));
      }
      if (data.stage !== "Measured") return;
      const delivered = performance.timeOrigin + performance.now() - data.sent;
      tick();
      stop();
      resolve([
        data.generation,
        data.index,
        data.insights,
        delivered,
        lag,
        buffers(data.report).reduce((s, b) => s + b.byteLength, 0),
      ]);
    };
    worker.postMessage({ kind: "benchmark", count, profile });
  });
}
async function workerBench() {
  output.textContent +=
    "\nProfile | Files | Generation, index, insights, delivery, timer lag (ms), transferred index bytes";
  for (const profile of ["wide", "nested"] as const) {
    for (const count of [1000, 10000, 100000]) {
      const samples: number[][] = [];
      for (let i = 0; i < 3; i++)
        samples.push(await workerTrial(count, profile));
      const median = samples[0].map(
        (_, i) => samples.map((row) => row[i]).sort((a, b) => a - b)[1],
      );
      output.textContent +=
        "\n" + profile + " | " + count + " | " + JSON.stringify(median);
    }
  }
}
