import { useEffect, useState } from "react";
import {
  newWorker,
  type Job,
  type Reply,
  type Request,
} from "../workers/protocol";

export function useReport(date: string | null, letter: string) {
  const [attempt, restart] = useState(0);
  const [cancelled, setCancelled] = useState(false);
  const [job, setJob] = useState<Job>({ stage: "Preparing" });
  useEffect(() => {
    if (cancelled) {
      setJob({ stage: "Cancelled" });
      return;
    }
    setJob({ stage: "Preparing" });
    let worker: Worker | undefined;
    let done = false;
    const stop = () => {
      done = true;
      worker?.terminate();
    };
    function fail() {
      if (!done) {
        stop();
        setJob({ stage: "Error" });
      }
    }
    try {
      worker = newWorker();
      worker.onerror = fail;
      worker.onmessageerror = fail;
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if (done || data.stage === "Measured") return;
        if (data.stage === "Complete" || data.stage === "Error") stop();
        setJob(data);
      };
      worker.postMessage({ kind: "demo", date, letter } satisfies Request);
    } catch {
      fail();
    }
    return stop;
  }, [date, letter, attempt, cancelled]);
  return {
    job,
    cancel: () => setCancelled(true),
    retry: () => {
      setCancelled(false);
      restart((n) => n + 1);
    },
  };
}
