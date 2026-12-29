import { useMemo, useState } from "react";
import { radial, path, point, type Segment } from "../engine/radial";
import { format, percent } from "../engine/analyze";
import { color } from "./Ring";
import type { Workspace } from "../state/useWorkspace";

export function Sunburst({ ws }: { ws: Workspace }) {
  const { positive, total } = ws.results;
  const arcs = useMemo(() => radial(positive), [positive]);
  const [focus, setFocus] = useState<Segment>();
  const active =
    focus && arcs.includes(focus)
      ? focus
      : arcs.find((s) => s.node && s.node === ws.selected);
  function choose(s: Segment) {
    setFocus(undefined);
    if (s.node) ws.activate(s.node);
    else {
      if (s.parent) ws.open(s.parent);
      ws.setMode("List");
    }
  }
  return (
    <section className="sun" aria-label="Sunburst map">
      <svg
        viewBox="-272 -272 544 544"
        role="group"
        aria-label="Folders and files by allocated space"
      >
        {arcs.map((s, i) => {
          const node = s.node;
          const title =
            (node
              ? node.path + node.entry.name
              : s.count + " more items in list") +
            " · " +
            format(s.bytes) +
            " · " +
            percent(s.bytes, total);
          const angle = ((s.start + s.end) * 90) / Math.PI;
          const [x, y] = point((s.start + s.end) / 2, (s.inner + s.outer) / 2);
          return (
            <g key={i}>
              <path
                d={path(s)}
                role="button"
                tabIndex={0}
                aria-label={title}
                fill={color(node?.category ?? s.parent?.category)}
                fillOpacity={1 - (s.depth - 1) * 0.16 - (i % 3) * 0.04}
                className={active === s ? "highlight" : ""}
                onMouseEnter={() => setFocus(s)}
                onMouseLeave={() => setFocus(undefined)}
                onFocus={() => setFocus(s)}
                onBlur={() => setFocus(undefined)}
                onClick={() => choose(s)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    choose(s);
                  } else if (e.key === "Escape") setFocus(undefined);
                }}
              >
                <title>{title}</title>
              </path>
              {node &&
                s.depth === 1 &&
                s.end - s.start > 0.46 &&
                node.entry.name.length <= 14 && (
                  <text
                    transform={`rotate(${angle > 90 && angle < 270 ? angle - 180 : angle} ${x} ${y})`}
                    x={x}
                    y={y}
                    dy=".35em"
                  >
                    {node.entry.name}
                  </text>
                )}
            </g>
          );
        })}
      </svg>
      <div className="sun-center">
        <small>
          {active ? (active.node?.entry.name ?? "More items") : "Allocated"}
        </small>
        <strong>{format(active?.bytes ?? total)}</strong>
        {active && percent(active.bytes, total)}
      </div>
      <div className="sun-caption">
        {active?.node
          ? active.node.path + active.node.entry.name
          : active
            ? "Open the complete list"
            : "Select a folder to explore or a file for details."}
      </div>
    </section>
  );
}
