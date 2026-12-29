import { analyze } from "../engine/analyze";
import { intelligence, growth, buffers } from "../engine/intelligence";
import { MockStorageProvider, captures } from "../providers/mock";
import { scenario } from "../providers/scenario";
import type { Request, Reply } from "./protocol";

const send = (message: Reply) => {
  const transfer = "report" in message ? buffers(message.report) : [];
  self.postMessage(message, { transfer });
};
self.onmessage = async ({ data }: MessageEvent<Request>) => {
  try {
    const progress = (percent: number) =>
      send({ stage: "Processing", percent });
    progress(5);
    if (data.kind === "benchmark") {
      const start = performance.now();
      const drive = scenario(data.count, data.profile);
      const generated = performance.now();
      const analysis = analyze(drive);
      const indexed = performance.now();
      const result = intelligence(analysis, captures[1], progress);
      const end = performance.now();
      send({
        stage: "Measured",
        generation: generated - start,
        index: indexed - generated,
        insights: end - indexed,
        report: result,
        sent: performance.timeOrigin + end,
      });
      return;
    }
    // Rebuild the two trusted fixtures from their identifiers, not from a cloned tree.
    const pair = await Promise.all(
      captures.map(async (date) => {
        const snapshot = await new MockStorageProvider(
          42,
          false,
          date,
        ).snapshot();
        const drive = snapshot.drives.find((d) => d.letter === data.letter);
        if (!drive) throw Error();
        return analyze(drive);
      }),
    );
    progress(25);
    const active = pair[captures.findIndex((date) => date === data.date)];
    if (!active) throw Error();
    const report = intelligence(active, data.date, progress);
    send({ stage: "Complete", report, changes: growth(pair[0], pair[1]) });
  } catch {
    send({ stage: "Error" });
  }
};
