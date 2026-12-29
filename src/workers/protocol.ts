import type { Report, growth } from "../engine/intelligence";
export type Request =
  | { kind: "demo"; date: string | null; letter: string }
  | { kind: "benchmark"; count: number; profile: "wide" | "nested" };
export type Job =
  | { stage: "Preparing" | "Cancelled" | "Error" }
  | { stage: "Processing"; percent: number }
  | { stage: "Complete"; report: Report; changes: ReturnType<typeof growth> };
export type Reply =
  | Job
  | {
      stage: "Measured";
      generation: number;
      index: number;
      insights: number;
      report: Report;
      sent: number;
    };
export const newWorker = () =>
  new Worker(new URL("./analysis.worker.ts", import.meta.url), {
    type: "module",
  });
