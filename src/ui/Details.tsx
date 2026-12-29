import { ArrowUpRight, Folder, HardDrive, FileText, X } from "lucide-react";
import { format, percent, sum, type Analysis } from "../engine/analyze";

import { color, Ring } from "../visualizations/Ring";
import type { Workspace } from "../state/useWorkspace";

export function Legend({
  ws,
  groups,
  distribution = false,
}: {
  ws: Workspace;
  groups: Analysis["groups"];
  distribution?: boolean;
}) {
  const total = sum(groups.map((g) => g.size));
  return (
    <div className="legend">
      {groups.map(({ category, size }) => (
        <button
          key={category}
          aria-pressed={ws.filters.category === category}
          onClick={() => {
            if (ws.page === "Overview") ws.go("Storage Explorer");
            ws.filter({
              category: ws.filters.category === category ? "" : category,
            });
          }}
        >
          <i style={{ background: color(category) }} />
          {category}
          {distribution && <small>{percent(size, total)}</small>}
          <b>{format(size)}</b>
        </button>
      ))}
    </div>
  );
}
export function Distribution({
  ws,
  overview = false,
}: {
  ws: Workspace;
  overview?: boolean;
}) {
  const { groups } = overview ? ws.data : ws.results;
  const total = sum(groups.map((g) => g.size));
  return (
    <section className="distribution">
      <Ring
        groups={groups}
        total={overview ? ws.data.capacity : total}
        label={overview ? "Capacity" : "Allocated"}
      />
      <div>
        <h2>
          {overview
            ? format(ws.data.used) + " used · " + format(ws.data.free) + " free"
            : "By category"}
        </h2>
        <Legend ws={ws} groups={groups} distribution={!overview} />
      </div>
    </section>
  );
}
export function Details({ ws }: { ws: Workspace }) {
  const { selected, folder, data, drive, results } = ws;
  const root = folder === data.root;
  const entry = (selected ?? folder).entry;
  const driveInfo = !selected && root && !results.recursive;
  const Icon = selected ? FileText : root ? HardDrive : Folder;
  const total = sum(results.groups.map((g) => g.size));
  return (
    <section className="details" aria-label="Details">
      <h2>
        <Icon />
        {selected ? (
          "File details"
        ) : root ? (
          drive.name + " (" + drive.letter + ":)"
        ) : (
          <span>{entry.name}</span>
        )}
        {selected && (
          <button
            aria-label="Close file details"
            onClick={() => ws.setSelected(undefined)}
          >
            <X />
          </button>
        )}
      </h2>
      {selected ? (
        <div className="file-info" aria-live="polite">
          <strong>{entry.name}</strong>
          <dl>
            <dt>Location</dt>
            <dd>{selected.path}</dd>
            <dt>Category</dt>
            <dd>{selected.category}</dd>
            <dt>Allocated size</dt>
            <dd>{format(entry.allocatedBytes)}</dd>
            <dt>Logical size</dt>
            <dd>{format(entry.logicalBytes)}</dd>
            {entry.kind === "file" && entry.syntheticHash && (
              <>
                <dt>Synthetic hash</dt>
                <dd>{entry.syntheticHash}</dd>
              </>
            )}
            <dt>Modified</dt>
            <dd>{entry.modifiedAt?.slice(0, 10) ?? "Unknown"}</dd>
          </dl>
          <button className="action" onClick={() => ws.reveal(selected)}>
            Show in folder <ArrowUpRight />
          </button>
        </div>
      ) : (
        <>
          <div className="metric">
            <strong>{format(driveInfo ? data.used : total)}</strong>{" "}
            {driveInfo
              ? "used"
              : results.recursive
                ? "in results"
                : "allocated"}
          </div>
          {driveInfo ? (
            <>
              <div className="meter">
                {data.capacity && data.used !== null
                  ? data.groups.map((g) => (
                      <i
                        key={g.category}
                        style={{
                          background: color(g.category),
                          width: ((g.size ?? 0) / data.capacity!) * 100 + "%",
                        }}
                      />
                    ))
                  : null}
              </div>
              <div className="space">
                <span>{format(data.free)} free</span>
                <span>{format(data.capacity)} total</span>
              </div>
            </>
          ) : (
            <p>
              {results.files.length.toLocaleString("en-US")} files ·{" "}
              {percent(total, data.used)} of used space
            </p>
          )}
          <div className="divider" />
          <h3>Categories</h3>
          <Legend ws={ws} groups={results.groups} />
        </>
      )}
    </section>
  );
}
