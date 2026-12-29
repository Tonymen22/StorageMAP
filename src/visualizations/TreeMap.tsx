import {
  memo,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { Folder, File, Layers } from "lucide-react";
import { format, percent, type NodeInfo } from "../engine/analyze";
import { blocks, layout } from "../engine/layout";
import { color } from "./Ring";

type Tile = ReturnType<typeof layout>[number];
function preview(tile: Tile) {
  let branch = tile.node;
  while (branch?.children.length === 1) branch = branch.children[0];
  if (!branch || branch.children.length < 2 || tile.w < 74 || tile.h < 64)
    return null;
  const items = blocks(
    branch.children.filter((n) => (n.entry.allocatedBytes ?? 0) > 0),
    24,
  );
  return (
    <svg aria-hidden="true" className="mosaic" width="100%" height="100%">
      {layout(items, tile.w, tile.h).map(({ x, y, w, h }, i) => (
        <rect
          key={i}
          x={x}
          y={y}
          width={w}
          height={h}
          fill="white"
          fillOpacity={0.02 + ((i * 7) % 5) * 0.035}
          stroke="white"
          strokeOpacity=".24"
          strokeWidth="1.4"
        />
      ))}
    </svg>
  );
}
interface MapProps {
  positive: NodeInfo[];
  total: number;
  selected?: NodeInfo;
  activate: (node: NodeInfo) => void;
  showList: () => void;
}
const Surface = memo(function Surface({
  tiles,
  selected,
  activate,
  total,
  showList,
  showTip,
}: Omit<MapProps, "positive"> & {
  tiles: Tile[];
  showTip: (tile?: Tile) => void;
}) {
  return tiles.map((tile) => {
    const { node, count, x, y, w, h, bytes } = tile;
    const folder = node?.entry.kind === "directory";
    const Icon = !node ? Layers : folder ? Folder : File;
    const name = node ? node.entry.name : count + " more items";
    const value = format(bytes);
    const large = w >= 152 && h >= 115;
    return (
      <button
        key={node?.entry.id ?? "aggregate"}
        className={"tile" + (large ? " large" : "")}
        style={
          {
            left: x,
            top: y,
            width: w,
            height: h,
            "--paint": color(node?.category),
          } as CSSProperties
        }
        aria-label={
          (node ? node.path + name : "Show " + name + " in list") +
          ", " +
          value +
          ", " +
          percent(bytes, total)
        }
        aria-pressed={node && !folder ? node === selected : undefined}
        onPointerEnter={() => showTip(tile)}
        onPointerLeave={() => showTip()}
        onFocus={() => showTip(tile)}
        onBlur={() => showTip()}
        onClick={() => {
          showTip();
          if (node) activate(node);
          else showList();
        }}
      >
        {preview(tile)}
        {w >= 58 && h >= 32 && (
          <span className="tile-copy">
            {h >= 90 && w >= 94 && <Icon className={folder ? "folder" : ""} />}
            <strong>{name}</strong>
            {h >= 60 && <span>{value}</span>}
          </span>
        )}
      </button>
    );
  });
});

export function TreeMap(props: MapProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [tip, showTip] = useState<Tile>();
  useLayoutEffect(() => {
    const observer = new ResizeObserver(
      ([
        {
          contentRect: { width: w, height: h },
        },
      ]) => setSize({ w, h }),
    );
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  const items = useMemo(() => blocks(props.positive), [props.positive]);
  const tiles = useMemo(() => layout(items, size.w, size.h), [items, size]);
  return (
    <div
      ref={ref}
      className="map"
      role="group"
      aria-label="Storage treemap"
      onKeyDown={(e) => {
        if (e.key === "Escape") showTip(undefined);
      }}
    >
      <Surface {...props} tiles={tiles} showTip={showTip} />
      {tip && tiles.includes(tip) && (
        <div
          role="tooltip"
          className="tooltip"
          style={{
            left: Math.max(0, Math.min(size.w - 258, tip.x + tip.w / 2 - 129)),
            ...(tip.y + tip.h / 2 < size.h / 2
              ? { top: tip.y + tip.h / 2 + 14 }
              : { bottom: size.h - tip.y - tip.h / 2 + 14 }),
          }}
        >
          <b>{tip.node?.entry.name ?? tip.count + " more items"}</b>
          <span>
            {tip.node
              ? tip.node.path + tip.node.entry.name
              : "Open the complete list"}
          </span>
          {format(tip.bytes)} · {percent(tip.bytes, props.total)}
        </div>
      )}
    </div>
  );
}
