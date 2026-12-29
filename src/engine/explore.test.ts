import { it, expect } from "vitest";
import { MockStorageProvider } from "../providers/mock";
import { analyze, directory, extension, percent } from "./analyze";
import { clearFilters, explore, compare, trail } from "./explore";
import { blocks, layout } from "./layout";

async function sample() {
  return analyze((await new MockStorageProvider().snapshot()).drives[0]);
}
it("indexes stable unique identities, paths and complete subtrees", async () => {
  const { nodes, root } = await sample();
  expect(new Set(nodes.map((n) => n.entry.id)).size).toBe(nodes.length);
  expect(nodes.map((n) => n.entry.id)).toEqual(
    (await sample()).nodes.map((n) => n.entry.id),
  );
  const match = explore(nodes, root, {
    ...clearFilters,
    name: "DISEN\u0303O & 日本語",
  }).rows[0];
  expect(
    trail(match)
      .slice(0, -1)
      .map((n) => n.entry.name),
  ).toEqual(["C:", "Users", "Demo", "Documents"]);
  expect(
    explore(nodes, match.parent!, { ...clearFilters, extension: "txt" })
      .rows[0],
  ).toBe(match);
  expect(
    explore(nodes, root.children[0], { ...clearFilters, extension: "txt" })
      .rows,
  ).toHaveLength(0);
  expect(extension("x.y.ZIP")).toBe("zip");
  expect(extension(".profile")).toBe("");
});
it("combines filters and avoids counting descendants of search hits twice", async () => {
  const { nodes, root } = await sample();
  const res = explore(nodes, root, { ...clearFilters, name: "Games" });
  expect(res.covered).toBeGreaterThan(0);
  expect(res.total).toBe(78.2e9);
  expect(res.groups.find((g) => g.category === "Games")?.size).toBe(res.total);
  const filtered = explore(nodes, root, {
    category: "Games",
    extension: "pak",
    name: "orbit",
  });
  expect(filtered.rows.map((n) => n.entry.name)).toEqual(["Orbit Worlds.pak"]);
});
it("keeps unknown and zero entries accessible without assigning areas and sorts missing data last", async () => {
  const file = (await sample()).files[0].entry;
  if (file.kind !== "file") throw Error();
  const rootDir = directory("z", "Z:", [
    directory("empty", "empty", []),
    { ...file, id: "null", allocatedBytes: null, modifiedAt: null },
    file,
  ]);
  const { nodes, root, used, free } = analyze({
    root: rootDir,
    letter: "Z",
    name: "Test",
    capacityBytes: 1e12,
  });
  expect(used).toBeNull();
  expect(free).toBeNull();
  const { positive, rows, unmapped } = explore(nodes, root, clearFilters);
  expect(positive).toHaveLength(1);
  expect(unmapped).toBe(2);
  expect(explore(nodes, rows[0], clearFilters).rows).toHaveLength(0);
  for (const sort of [
    "Size ↑",
    "Size ↓",
    "Modified ↓",
    "Modified ↑",
  ] as const) {
    const sorted = [...rows].sort(compare(sort));
    expect(sorted.at(-1)?.entry.id).toBe("null");
    if (sort.startsWith("Size"))
      expect(sorted[0].entry.allocatedBytes).toBe(
        sort === "Size ↑" ? 0 : file.allocatedBytes,
      );
  }
  expect(percent(null, 100)).toBe("—");
  expect(percent(0, 100)).toBe("0%");
});
it("conserves areas after resizing and aggregation without minimum tile sizes", async () => {
  const { nodes, root, used } = await sample();
  const { positive } = explore(nodes, root, clearFilters, true);
  const items = blocks(positive);
  expect(items).toHaveLength(150);
  expect(items.reduce((s, b) => s + b.count, 0)).toBe(positive.length);
  for (const [w, h] of [
    [939, 483],
    [312, 571],
  ]) {
    const tiles = layout(items, w, h);
    expect(tiles.reduce((s, t) => s + t.w * t.h, 0)).toBeCloseTo(w * h);
    for (const t of tiles)
      expect((t.w * t.h) / (w * h)).toBeCloseTo(t.bytes / used!, 10);
  }
  expect(layout([], 10, 10)).toEqual([]);
});
it("creates deterministic synthetic scenarios without touching storage", async () => {
  const { scenario } = await import("../providers/scenario");
  for (const size of [1000, 10000, 100000]) {
    const drive = scenario(size);
    expect(drive.root.children).toHaveLength(size);
    expect(drive.root.allocatedBytes).toBeLessThanOrEqual(drive.capacityBytes!);
  }
});
