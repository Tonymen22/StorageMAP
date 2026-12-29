import { hierarchy, treemap, treemapBinary } from "d3-hierarchy";
import type { NodeInfo } from "./analyze";

export interface Block {
  node?: NodeInfo;
  bytes: number;
  count: number;
}
export function blocks(positive: NodeInfo[], limit = 150) {
  const sorted = [...positive].sort(
    (a, b) => b.entry.allocatedBytes! - a.entry.allocatedBytes!,
  );
  const individual = sorted.length > limit ? limit - 1 : sorted.length;
  const result: Block[] = sorted
    .slice(0, individual)
    .map((node) => ({ node, bytes: node.entry.allocatedBytes!, count: 1 }));
  if (individual < sorted.length)
    result.push({
      bytes: sorted
        .slice(individual)
        .reduce((s, n) => s + n.entry.allocatedBytes!, 0),
      count: sorted.length - individual,
    });
  return result.sort((a, b) => b.bytes - a.bytes);
}
export function layout(items: Block[], width: number, height: number) {
  if (!items.length || width <= 0 || height <= 0) return [];
  const root = hierarchy<Block>({ bytes: 0, count: 0 }, (d) =>
    d.count === 0 ? items : null,
  ).sum((d) => d.bytes);
  return treemap<Block>()
    .tile(treemapBinary)
    .size([width, height])(root)
    .leaves()
    .map(({ data, x0, y0, x1, y1 }) => ({
      ...data,
      x: x0,
      y: y0,
      w: x1 - x0,
      h: y1 - y0,
    }));
}
