import { hierarchy, partition } from "d3-hierarchy";
import type { NodeInfo } from "./analyze";
import { blocks, type Block } from "./layout";

interface Branch extends Block {
  children?: Branch[];
}
export function radial(positive: NodeInfo[]) {
  if (!positive.length) return [];
  const root: Branch = { count: 0, bytes: 0, children: blocks(positive, 60) };
  let level = root.children!;
  for (let depth = 1; depth < 3; depth++) {
    const parents = level.filter((b) => b.node?.entry.kind === "directory");
    const budget = Math.floor(90 / Math.max(1, parents.length));
    level = [];
    for (const parent of parents) {
      const children = parent.node!.children.filter(
        (c) => (c.entry.allocatedBytes ?? 0) > 0,
      );
      if (children.length) {
        parent.children = blocks(children, budget);
        level.push(...parent.children);
      }
    }
  }
  const tree = hierarchy(root).sum((d) => (d.children ? 0 : d.bytes));
  return partition<Branch>()
    .size([2 * Math.PI, tree.height + 1])(tree)
    .descendants()
    .slice(1)
    .map((d) => {
      const width = 174 / tree.height;
      return {
        ...d.data,
        start: d.x0,
        end: d.x1,
        inner: 90 + width * (d.depth - 1),
        outer: 90 + width * d.depth,
        depth: d.depth,
        parent: d.parent?.data.node,
      };
    });
}
export type Segment = ReturnType<typeof radial>[number];
export function point(angle: number, r: number) {
  return [r * Math.sin(angle), -r * Math.cos(angle)];
}
// Two half arcs also represent a full circle for single-child folders.
export function path({ start, end, inner, outer }: Segment) {
  const mid = (start + end) / 2;
  const arc = (r: number, to: number, sweep: number) =>
    " A " + r + " " + r + " 0 0 " + sweep + " " + point(to, r);
  return (
    "M " +
    point(start, outer) +
    arc(outer, mid, 1) +
    arc(outer, end, 1) +
    " L " +
    point(end, inner) +
    arc(inner, mid, 0) +
    arc(inner, start, 0) +
    " Z"
  );
}
