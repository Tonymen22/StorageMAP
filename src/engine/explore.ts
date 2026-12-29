import { groupFiles, type NodeInfo } from "./analyze";
import type { Category } from "../domain/model";

export const sorts = ["Size ↓", "Size ↑", "Modified ↓", "Modified ↑"] as const;
export type Sort = (typeof sorts)[number];
export interface Filters {
  collection?: { label: string; indices: ReadonlySet<number> };
  name: string;
  category: Category | "";
  extension: string;
}
export const clearFilters: Filters = {
  collection: undefined,
  name: "",
  category: "",
  extension: "",
};

export function trail(node: NodeInfo) {
  const result: NodeInfo[] = [];
  for (let n: NodeInfo | undefined = node; n; n = n.parent) result.unshift(n);
  return result;
}
export function compare(sort: Sort) {
  const field = sort.startsWith("Size") ? "allocatedBytes" : "modifiedAt";
  const sign = sort.endsWith("↑") ? 1 : -1;
  return (a: NodeInfo, b: NodeInfo) => {
    const x = a.entry[field],
      y = b.entry[field];
    if (x === y) return a.start - b.start;
    if (x === null) return 1;
    if (y === null) return -1;
    return x > y ? sign : -sign;
  };
}
export function explore(
  nodes: NodeInfo[],
  folder: NodeInfo,
  filters: Filters,
  filesOnly = false,
) {
  const { extension, category, collection } = filters;
  const name = filters.name.normalize().toLowerCase().trim();
  const recursive = !!(
    collection ||
    filesOnly ||
    name ||
    category ||
    extension
  );
  const rows: NodeInfo[] = [],
    roots: NodeInfo[] = [],
    files: NodeInfo[] = [];
  let coveredUntil = 0;
  for (let i = folder.start + 1; i < folder.end; i++) {
    const node = nodes[i],
      { entry } = node;
    const file = entry.kind === "file";
    const match = recursive
      ? (!(category || extension || filesOnly || collection) || file) &&
        (!collection || collection.indices.has(i)) &&
        (!category || node.category === category) &&
        (!extension || node.extension === extension) &&
        (!name || entry.name.normalize().toLowerCase().includes(name))
      : node.parent === folder;
    if (match) rows.push(node);
    // A matching directory already accounts for all its descendants in both charts.
    if (match && i >= coveredUntil) {
      roots.push(node);
      coveredUntil = node.end;
    }
    if (file && i < coveredUntil) files.push(node);
  }
  const positive = roots.filter((n) => (n.entry.allocatedBytes ?? 0) > 0);
  return {
    rows,
    recursive,
    files,
    groups: groupFiles(files),
    positive,
    unmapped: roots.length - positive.length,
    covered: rows.length - roots.length,
    total: positive.reduce((acc, n) => acc + n.entry.allocatedBytes!, 0),
  };
}
