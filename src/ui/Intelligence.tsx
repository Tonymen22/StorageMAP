import {
  Copy,
  ArrowDownToLine,
  Package,
  Disc3,
  FileArchive,
  Maximize2,
  Clock3,
  Folder,
  ChevronRight,
  ArrowUpRight,
  Files,
  ShieldCheck,
  TriangleAlert,
  FileClock,
  CheckCircle2,
  RotateCw,
} from "lucide-react";
import { format, percent, sum } from "../engine/analyze";
import { rules, type Report, type Bucket } from "../engine/intelligence";
import type { Workspace } from "../state/useWorkspace";
import { useReport } from "../state/useReport";
import { Snapshots } from "./Snapshots";
import "./intelligence.css";

const icons = [
  Copy,
  ArrowDownToLine,
  FileClock,
  Package,
  Disc3,
  FileArchive,
  Maximize2,
  Clock3,
  Folder,
];
type Props = { ws: Workspace; report: Report };

function Insights({ ws, report }: Props) {
  const { review, findings, temporary, hotspots } = report;
  const inspect = (b: Bucket) => ws.inspect(b.label, b.indices);
  return (
    <div className="insight-layout">
      <section className="sheet">
        <div className="finding column-names">
          <span>Finding & criteria</span>
          <span>Files</span>
          <span>Size</span>
        </div>
        {findings.map((bucket, i) => {
          const Icon = icons[i];
          return (
            <button
              key={bucket.label}
              className="finding"
              disabled={!bucket.indices.length}
              onClick={() => inspect(bucket)}
            >
              <span className="criterion">
                <span className="glyph">
                  <Icon />
                </span>
                <span>
                  <b>{bucket.label}</b>
                  <small>{rules[i][1]}</small>
                </span>
              </span>
              <span>{bucket.indices.length}</span>
              <b>{format(bucket.size)}</b>
              <ChevronRight />
            </button>
          );
        })}
      </section>
      <section className="review">
        <h3>Review candidates</h3>
        <strong>{format(review.size)}</strong>
        <button
          className="link"
          disabled={!review.indices.length}
          onClick={() => inspect(review)}
        >
          {review.indices.length} unique files <ArrowUpRight />
        </button>
        <p>
          Each file counts once across rules. This is occupied space, not
          guaranteed savings.
        </p>
        <div className="divider" />
        <h2>
          <ShieldCheck /> Lower risk
        </h2>
        <p>
          Temporary files older than 30 days may be removable after checking for
          active use.
        </p>
        <button
          className="link"
          disabled={!temporary.indices.length}
          onClick={() => inspect(temporary)}
        >
          {temporary.indices.length} files · {format(temporary.size)}{" "}
          <ArrowUpRight />
        </button>
        <div className="divider" />
        <h2>Storage hotspots</h2>
        <p>For context only. System files are excluded from review totals.</p>
        {hotspots.map((index) => {
          const n = ws.data.nodes[index];
          return (
            <button className="hotspot" key={index} onClick={() => ws.open(n)}>
              <Folder />
              {n.entry.name}
              <b>{percent(n.entry.allocatedBytes, ws.data.used)}</b>
            </button>
          );
        })}
        {!hotspots.length && <small>No folders above the threshold.</small>}
      </section>
    </div>
  );
}
function FileAge({ ws, report }: Props) {
  return (
    <section className="sheet">
      <div className="band column-names">
        <span>Last modified</span>
        <span>Share of used space</span>
        <span>Files</span>
        <span>Size</span>
      </div>
      {report.ages.map((bucket, i) => {
        const ratio =
          ws.data.used && bucket.size !== null ? bucket.size / ws.data.used : 0;
        return (
          <button
            key={bucket.label}
            className="band"
            disabled={!bucket.indices.length}
            onClick={() => ws.inspect(bucket.label, bucket.indices)}
          >
            <b>{bucket.label}</b>
            <span className="portion">
              <span className="meter">
                <i
                  style={{
                    width: ratio * 100 + "%",
                    background: [
                      "var(--applications)",
                      "var(--documents)",
                      "var(--images)",
                      "var(--games)",
                      "var(--videos)",
                      "var(--system)",
                      "var(--other)",
                    ][i],
                  }}
                />
              </span>
              {percent(bucket.size, ws.data.used)}
            </span>
            <span>{bucket.indices.length}</span>
            <b>{format(bucket.size)}</b>
            <ChevronRight />
          </button>
        );
      })}
      <p className="note">
        Age is measured at capture from the modification date. It does not
        indicate when a file was last opened.
      </p>
    </section>
  );
}
function Duplicates({ ws, report }: Props) {
  const { marked, setMarked } = ws;
  const selected = [...marked].map((i) => ws.data.nodes[i]);
  return (
    <>
      <div className="selection-bar">
        <Copy />
        <b>{report.duplicates.length} duplicate groups</b>
        <span aria-live="polite">
          {selected.length} selected ·{" "}
          {format(sum(selected.map((n) => n.entry.allocatedBytes)))}
        </span>
        <button
          className="link"
          disabled={!marked.size}
          onClick={() => setMarked(new Set())}
        >
          Clear selection
        </button>
      </div>
      <p className="explain">
        Matches require the same synthetic hash and logical size. Selection is
        for review only. Hard links may share space, so totals can overstate
        possible savings.
      </p>
      {!report.duplicates.length && (
        <section className="empty">
          <Files />
          No matching copies on this drive.
        </section>
      )}
      <div className="duplicates">
        {report.duplicates.map((indices) => {
          const first = ws.data.nodes[indices[0]].entry;
          if (first.kind !== "file") return null;
          return (
            <section className="sheet" key={first.id}>
              <div className="group-title">
                <b>{first.name}</b>
                <small>
                  {indices.length} copies · {format(first.logicalBytes)} each
                </small>
                <code>{first.syntheticHash}</code>
              </div>
              {indices.map((index) => {
                const n = ws.data.nodes[index];
                return (
                  <div className="duplicate" key={index}>
                    <label>
                      <input
                        type="checkbox"
                        checked={marked.has(index)}
                        disabled={n.category === "System"}
                        onChange={() => {
                          const next = new Set(marked);
                          if (next.has(index)) next.delete(index);
                          else next.add(index);
                          setMarked(next);
                        }}
                      />
                      <span>
                        {n.path}
                        <b>{n.entry.name}</b>
                      </span>
                    </label>
                    <span>
                      {n.entry.modifiedAt?.slice(0, 10) ?? "Unknown date"}
                    </span>
                    <b>{format(n.entry.allocatedBytes)}</b>
                    <button
                      className="link"
                      aria-label={
                        "Show " + n.path + n.entry.name + " in explorer"
                      }
                      onClick={() => ws.reveal(n)}
                    >
                      Show <ArrowUpRight />
                    </button>
                  </div>
                );
              })}
              {indices.every((i) => marked.has(i)) && (
                <p className="warning" role="alert">
                  <TriangleAlert />
                  All copies selected. Keep at least one copy.
                </p>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
export function Intelligence({ ws }: { ws: Workspace }) {
  const { job, cancel, retry } = useReport(
    ws.snapshot.capturedAt,
    ws.drive.letter,
  );

  if (job.stage !== "Complete") {
    const active = job.stage === "Processing" || job.stage === "Preparing";
    return (
      <section className="empty" aria-live="polite">
        <h2>{job.stage === "Error" ? "Analysis unavailable" : job.stage}</h2>
        {job.stage === "Processing" && (
          <progress
            aria-label="Analysis progress"
            value={job.percent}
            max="100"
          />
        )}
        <button className="action" onClick={active ? cancel : retry}>
          {active ? "Cancel" : "Retry"}
        </button>
      </section>
    );
  }
  return (
    <>
      <div className="run-line" role="status">
        <CheckCircle2 /> Analysis complete{" "}
        <span>· Captured {ws.snapshot.capturedAt?.slice(0, 10)}</span>
        <button className="link" onClick={retry}>
          <RotateCw />
          Analyze again
        </button>
      </div>
      {ws.page === "Insights" ? (
        <Insights ws={ws} report={job.report} />
      ) : ws.page === "File Age" ? (
        <FileAge ws={ws} report={job.report} />
      ) : ws.page === "Snapshots" ? (
        <Snapshots ws={ws} changes={job.changes} />
      ) : (
        <Duplicates ws={ws} report={job.report} />
      )}
    </>
  );
}
