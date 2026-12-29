import { useState } from "react";
import { ArrowDownToLine, ClipboardPaste } from "lucide-react";
import type { Workspace } from "../state/useWorkspace";
import type { growth } from "../engine/intelligence";
import { format } from "../engine/analyze";
import { captures, MockStorageProvider } from "../providers/mock";
import {
  exportDemo,
  SnapshotStorageProvider,
  MAX_BYTES,
} from "../providers/snapshots";

export function Snapshots({
  ws,
  changes,
}: {
  ws: Workspace;
  changes: ReturnType<typeof growth>;
}) {
  const [text, setText] = useState("");
  const [notice, setNotice] = useState("");
  const [folders, setFolders] = useState(true);
  const rows = folders ? changes.folders : changes.categories;
  async function importDemo() {
    try {
      const snapshot = await new SnapshotStorageProvider(text).snapshot();
      ws.load(snapshot);
      setNotice("Demo loaded.");
      setText("");
    } catch {
      setNotice(
        "Invalid snapshot. Paste an unchanged demo export (up to 512 KB).",
      );
    }
  }
  return (
    <div className="insight-layout">
      <section className="sheet">
        <div className="growth-head">
          <h2>Storage growth</h2>
          <div className="modes">
            <button aria-pressed={folders} onClick={() => setFolders(true)}>
              Folders
            </button>
            <button aria-pressed={!folders} onClick={() => setFolders(false)}>
              Categories
            </button>
          </div>
        </div>
        <div className="growth column-names">
          <span>{folders ? "Root folder" : "Category"}</span>
          <span>Jan 1, 2025</span>
          <span>Apr 1, 2025</span>
          <span>Change</span>
        </div>
        {rows.map(({ label, before, after, delta }) => (
          <div className="growth" key={label}>
            <b>{label}</b>
            <span>{format(before)}</span>
            <span>{format(after)}</span>
            <b className={delta ? "change" : ""}>
              {delta === null
                ? "Unknown"
                : (delta > 0 ? "+" : delta < 0 ? "−" : "") +
                  format(Math.abs(delta))}
            </b>
          </div>
        ))}
      </section>
      <section className="review snapshots">
        <h2>Active snapshot</h2>
        <p>Switch the demo used throughout the app.</p>
        {captures.map((date) => (
          <button
            key={date}
            aria-pressed={date === ws.snapshot.capturedAt}
            className="snapshot"
            onClick={async () =>
              ws.load(await new MockStorageProvider(42, false, date).snapshot())
            }
          >
            {date.slice(0, 10)}{" "}
            {date === ws.snapshot.capturedAt && <b>Active</b>}
          </button>
        ))}
        <div className="divider" />
        <h2>Demo JSON</h2>
        <p>
          Export to this field to copy the JSON. Only paste unedited StorageMAP
          demos here.
        </p>
        <button
          className="link"
          onClick={() => {
            setText(exportDemo(ws.snapshot));
            setNotice("Export ready. Select and copy the JSON.");
          }}
        >
          <ArrowDownToLine />
          Export snapshot
        </button>
        <textarea
          rows={5}
          aria-label="Demo JSON"
          placeholder="Paste demo JSON"
          spellCheck={false}
          maxLength={MAX_BYTES + 1}
          value={text}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            setNotice("");
            setText(e.target.value);
          }}
        />
        <button className="action" disabled={!text} onClick={importDemo}>
          <ClipboardPaste />
          Import demo
        </button>
        <p role="status">{notice}</p>
      </section>
    </div>
  );
}
