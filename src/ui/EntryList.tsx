import { useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { File, Folder, ChevronRight } from "lucide-react";
import { format, type NodeInfo } from "../engine/analyze";
import { color } from "../visualizations/Ring";

const height = 60;
const windowSize = 40;
export function EntryList({
  rows,
  selected,
  activate,
}: {
  rows: NodeInfo[];
  selected?: NodeInfo;
  activate: (node: NodeInfo) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [start, setStart] = useState(0);
  const [cursor, setCursor] = useState(0);
  const pending = useRef<number | null>(null);
  function move(index: number, focus: boolean) {
    const el = ref.current!;
    if (index * height < el.scrollTop) el.scrollTop = index * height;
    else if ((index + 1) * height > el.scrollTop + el.clientHeight)
      el.scrollTop = (index + 1) * height - el.clientHeight;
    setStart(Math.max(0, Math.floor(el.scrollTop / height) - 5));
    setCursor(index);
    if (focus) pending.current = index;
  }
  useLayoutEffect(() => {
    move(Math.max(0, selected ? rows.indexOf(selected) : 0), false);
  }, [rows, selected]);
  useLayoutEffect(() => {
    if (pending.current !== null) {
      ref.current
        ?.querySelector<HTMLButtonElement>(
          '[data-index="' + pending.current + '"]',
        )
        ?.focus({ preventScroll: true });
      pending.current = null;
    }
  });
  const first = Math.min(start, Math.max(0, rows.length - windowSize));
  const tabIndex =
    cursor < first || cursor >= first + windowSize ? first : cursor;
  return (
    <div className="table" style={{ "--row": height + "px" } as CSSProperties}>
      <div className="row labels">
        <span>Name</span>
        <span>Modified</span>
        <span>Size</span>
      </div>
      <div
        className="scroll"
        ref={ref}
        role="list"
        aria-label="Files and folders"
        onScroll={(e) =>
          setStart(
            Math.max(0, Math.floor(e.currentTarget.scrollTop / height) - 5),
          )
        }
      >
        <div
          style={{ height: height * rows.length, paddingTop: first * height }}
        >
          {rows.slice(first, first + windowSize).map((node, i) => {
            const index = i + first,
              { entry, path } = node,
              folder = entry.kind === "directory";
            const Icon = folder ? Folder : File;
            return (
              <div
                role="listitem"
                key={entry.id}
                aria-posinset={index + 1}
                aria-setsize={rows.length}
              >
                <button
                  className="row"
                  data-index={index}
                  tabIndex={index === tabIndex ? 0 : -1}
                  aria-pressed={folder ? undefined : selected === node}
                  onFocus={() => setCursor(index)}
                  onClick={() => activate(node)}
                  onKeyDown={(e) => {
                    const target = (
                      {
                        ArrowDown: index + 1,
                        ArrowUp: index - 1,
                        Home: 0,
                        End: rows.length - 1,
                        PageDown: index + 6,
                        PageUp: index - 6,
                      } as Record<string, number>
                    )[e.key];
                    if (typeof target === "number") {
                      e.preventDefault();
                      move(
                        Math.max(0, Math.min(target, rows.length - 1)),
                        true,
                      );
                    }
                  }}
                >
                  <span className="item">
                    <Icon style={{ color: color(node.category) }} />
                    <span title={path + entry.name}>
                      <b>{entry.name}</b>
                      <small>{path}</small>
                    </span>
                  </span>
                  <span>{entry.modifiedAt?.slice(0, 10) ?? "Unknown"}</span>
                  <span>
                    {format(entry.allocatedBytes)}
                    {folder && <ChevronRight />}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
