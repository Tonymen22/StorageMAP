import {
  categories,
  type Category,
  type Drive,
  type Directory,
  type FileEntry,
} from "../domain/model";

export function sum(values: (number | null)[]) {
  return values.reduce<number | null>(
    (a, b) => (a === null || b === null ? null : a + b),
    0,
  );
}
export function directory(
  id: string,
  name: string,
  children: Directory["children"],
): Directory {
  return {
    id,
    name,
    children,
    kind: "directory",
    modifiedAt: children.reduce<string | null>(
      (date, c) =>
        c.modifiedAt && (!date || c.modifiedAt > date) ? c.modifiedAt : date,
      null,
    ),
    logicalBytes: sum(children.map((c) => c.logicalBytes)),
    allocatedBytes: sum(children.map((c) => c.allocatedBytes)),
  };
}

export interface NodeInfo {
  entry: FileEntry | Directory;
  parent?: NodeInfo;
  path: string;
  children: NodeInfo[];
  start: number;
  end: number;
  category?: Category;
  extension: string;
}
export function extension(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > 0
    ? name
        .slice(dot + 1)
        .normalize()
        .toLowerCase()
    : "";
}

export function groupFiles(nodes: NodeInfo[]) {
  const totals = new Map<Category, number | null>(
    categories.map((c) => [c, 0]),
  );
  for (const { entry } of nodes) {
    if (entry.kind === "file") {
      const previous = totals.get(entry.category)!;
      totals.set(
        entry.category,
        previous === null || entry.allocatedBytes === null
          ? null
          : previous + entry.allocatedBytes,
      );
    }
  }
  return categories.map((category) => ({
    category,
    size: totals.get(category)!,
  }));
}

export interface Analysis {
  root: NodeInfo;
  nodes: NodeInfo[];
  files: NodeInfo[];
  groups: ReturnType<typeof groupFiles>;
  capacity: number | null;
  used: number | null;
  free: number | null;
  extensions: string[];
}
export function analyze(drive: Drive): Analysis {
  const nodes: NodeInfo[] = [];
  const files: Analysis["files"] = [];
  const extensions = new Set<string>();
  function visit(
    entry: NodeInfo["entry"],
    path: string,
    parent?: NodeInfo,
  ): NodeInfo {
    const node: NodeInfo = {
      entry,
      parent,
      path,
      children: [],
      start: nodes.length,
      end: 0,
      extension: "",
    };
    nodes.push(node);
    if (entry.kind === "directory") {
      node.children = entry.children.map((child) =>
        visit(child, path + entry.name + "\\", node),
      );
      // Mixed folders inherit the category of their largest child.
      let max = -1;
      for (const child of node.children) {
        if ((child.entry.allocatedBytes ?? -1) > max) {
          node.category = child.category;
          max = child.entry.allocatedBytes!;
        }
      }
    } else {
      files.push(node);
      node.category = entry.category;
      node.extension = extension(entry.name);
      if (node.extension) extensions.add(node.extension);
    }
    node.end = nodes.length;
    return node;
  }
  const root = visit(drive.root, "");
  const used = drive.root.allocatedBytes,
    capacity = drive.capacityBytes;
  const free = used === null || capacity === null ? null : capacity - used;
  if (free !== null && free < 0) throw Error("Drive over capacity");
  files.sort(
    (a, b) => (b.entry.allocatedBytes ?? -1) - (a.entry.allocatedBytes ?? -1),
  );
  return {
    root,
    nodes,
    files,
    groups: groupFiles(nodes),
    capacity,
    used,
    free,
    extensions: [...extensions].sort(),
  };
}
export function format(n: number | null) {
  if (n === null) return "Unknown";
  const i = n === 0 ? 0 : Math.min(4, Math.floor(Math.log10(n) / 3));
  return +(n / 1000 ** i).toFixed(1) + " " + ["B", "KB", "MB", "GB", "TB"][i];
}
export function percent(n: number | null, total: number | null) {
  if (n === null || !total) return "—";
  const p = (n / total) * 100;
  return p > 0 && p < 0.1 ? "<0.1%" : +p.toFixed(1) + "%";
}
