import {
  categories,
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
  name: string,
  children: Directory["children"],
): Directory {
  return {
    name,
    children,
    kind: "directory",
    modifiedAt: null,
    logicalBytes: sum(children.map((c) => c.logicalBytes)),
    allocatedBytes: sum(children.map((c) => c.allocatedBytes)),
  };
}
export function analyze(drive: Drive) {
  const files: (FileEntry & { path: string })[] = [];
  function visit(dir: Directory, path: string) {
    for (const item of dir.children) {
      if (item.kind === "directory") visit(item, path + item.name + "\\");
      else files.push({ ...item, path });
    }
  }
  visit(drive.root, drive.letter + ":\\");
  const used = drive.root.allocatedBytes,
    capacity = drive.capacityBytes;
  const free = used === null || capacity === null ? null : capacity - used;
  if (free !== null && free < 0) throw Error("Drive over capacity");
  const groups = categories.map((category) => ({
    category,
    size: sum(
      files.filter((f) => f.category === category).map((f) => f.allocatedBytes),
    ),
  }));
  return {
    capacity,
    used,
    free,
    groups,
    files: files.sort(
      (a, b) => (b.allocatedBytes ?? -1) - (a.allocatedBytes ?? -1),
    ),
  };
}
export function format(n: number | null) {
  if (n === null) return "Unknown";
  const i = n === 0 ? 0 : Math.min(4, Math.floor(Math.log10(n) / 3));
  return +(n / 1000 ** i).toFixed(1) + " " + ["B", "KB", "MB", "GB", "TB"][i];
}
