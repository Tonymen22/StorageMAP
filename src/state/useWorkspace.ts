import { useMemo, useState } from "react";
import type { Snapshot } from "../domain/model";
import { analyze, type NodeInfo } from "../engine/analyze";
import {
  clearFilters,
  compare,
  explore,
  type Filters,
  type Sort,
} from "../engine/explore";

export const pages = [
  "Overview",
  "Storage Explorer",
  "Largest Files",
  "Insights",
  "Duplicate Finder",
  "File Age",
  "Snapshots",
  "Settings",
  "About",
] as const;
export const modes = ["Treemap", "List", "Sunburst", "Categories"] as const;
export type Page = (typeof pages)[number];
export type Mode = (typeof modes)[number];

export function useWorkspace(initial: Snapshot) {
  const [snapshot, setSnapshot] = useState(initial);
  const [page, setPage] = useState<Page>("Storage Explorer");
  const [drive, setDrive] = useState(snapshot.drives[0]);
  const [mode, setMode] = useState<Mode>("Treemap");
  const [location, setLocation] = useState<NodeInfo>();
  const [selected, setSelected] = useState<NodeInfo>();
  const [filters, setFilters] = useState(clearFilters);
  const [sort, setSort] = useState<Sort>("Size ↓");
  const [marked, setMarked] = useState(new Set<number>());
  const [dark, setDark] = useState(false);
  const data = useMemo(() => analyze(drive), [drive]);
  const folder = location ?? data.root;
  const largest = page === "Largest Files";
  const results = useMemo(
    () => explore(data.nodes, folder, filters, largest),
    [data, folder, filters, largest],
  );
  const needsOrder = largest || mode === "List";
  const rows = useMemo(() => {
    if (!needsOrder) return results.rows;
    if (
      largest &&
      sort === "Size ↓" &&
      !filters.collection &&
      !filters.name &&
      !filters.extension &&
      !filters.category
    )
      return data.files;
    return [...results.rows].sort(compare(sort));
  }, [data, filters, largest, needsOrder, results, sort]);

  function filter(change: Partial<Filters>) {
    setSelected(undefined);
    setFilters((old) => ({ ...old, ...change }));
  }
  function go(next: Page) {
    setPage(next);
    if (
      page !== next &&
      (next === "Largest Files" ||
        next === "Overview" ||
        page === "Largest Files")
    ) {
      setLocation(undefined);
      setSelected(undefined);
      setFilters(clearFilters);
      setSort("Size ↓");
    }
  }
  function open(node: NodeInfo) {
    setPage("Storage Explorer");
    setLocation(node);
    setSelected(undefined);
    setFilters(clearFilters);
  }
  function activate(node: NodeInfo) {
    if (node.entry.kind === "directory") open(node);
    else setSelected(node);
  }
  function reveal(node: NodeInfo) {
    open(node.parent!);
    setMode("List");
    setSelected(node);
  }
  function load(next: Snapshot) {
    setMarked(new Set());
    setSnapshot(next);
    setDrive(
      next.drives.find((d) => d.letter === drive.letter) ?? next.drives[0],
    );
    setLocation(undefined);
    setSelected(undefined);
    setFilters(clearFilters);
  }
  function inspect(label: string, indices: Iterable<number>) {
    open(data.root);
    setMode("List");
    setFilters({
      ...clearFilters,
      collection: { label, indices: new Set(indices) },
    });
  }
  return {
    snapshot,
    load,
    inspect,
    marked,
    setMarked,
    page,
    go,
    drive,
    data,
    folder,
    mode,
    setMode,
    filters,
    filter,
    sort,
    setSort,
    results,
    rows,
    selected,
    setSelected,
    activate,
    open,
    reveal,
    dark,
    toggle: () => setDark(!dark),
    select: (d: typeof drive) => {
      setMarked(new Set());
      setDrive(d);
      setLocation(undefined);
      setSelected(undefined);
      setFilters(clearFilters);
      if (page === "About" || page === "Settings") setPage("Storage Explorer");
    },
  };
}
export type Workspace = ReturnType<typeof useWorkspace>;
