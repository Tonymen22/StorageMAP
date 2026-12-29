import { expect, it } from "vitest";
import type { FileEntry } from "../domain/model";
import { MockStorageProvider, captures } from "../providers/mock";
import { scenario } from "../providers/scenario";
import { classify } from "./classify";
import { analyze, directory, sum } from "./analyze";
import {
  ageIndex,
  buffers,
  daysOld,
  duplicateGroups,
  growth,
  intelligence,
} from "./intelligence";
import { radial, path } from "./radial";
import { clearFilters, explore } from "./explore";

const sample = async (date: (typeof captures)[number] = captures[1]) =>
  analyze(
    (await new MockStorageProvider(42, false, date).snapshot()).drives[0],
  );
const file: FileEntry = {
  kind: "file",
  id: "a",
  name: "Setup.exe",
  logicalBytes: 1,
  allocatedBytes: 1,
  modifiedAt: null,
};

it("classifies by metadata, path, type, suffix and name with a single fallback", () => {
  expect(classify({ ...file, system: true }, "C:\\Downloads\\")).toBe("System");
  expect(classify(file, "C:\\WINDOWS\\Downloads\\")).toBe("System");
  expect(classify(file, "C:\\Downloads\\")).toBe("Downloads");
  expect(classify(file, "C:\\")).toBe("Applications");
  expect(classify({ ...file, name: "x.JpG" }, "")).toBe("Images");
  expect(classify({ ...file, name: "x", mime: "video/webm" }, "")).toBe(
    "Videos",
  );
  expect(classify({ ...file, name: "README" }, "")).toBe("Documents");
  expect(classify({ ...file, name: "x.unknown" }, "")).toBe("Other");
});
it("separates near matches, sizes and absent synthetic hashes", async () => {
  const a = await sample();
  const groups = duplicateGroups(a.files);
  expect(groups.map((g) => g.length).sort()).toEqual([2, 2, 3]);
  expect(
    groups
      .flat()
      .some(
        (n) =>
          n.entry.name === "Portrait.jpg" ||
          n.entry.name === "Annual report.pdf",
      ),
  ).toBe(false);
  const raw = [
    file,
    { ...file, id: "b" },
    { ...file, syntheticHash: "h", id: "c" },
    { ...file, syntheticHash: "h", id: "d", logicalBytes: 3 },
  ];
  expect(
    duplicateGroups(
      analyze({ ...scenario(0), root: directory("S", "S:", raw) }).files,
    ),
  ).toEqual([]);
});
it("counts each review candidate once and protects system files", async () => {
  const a = await sample(),
    report = intelligence(a, captures[1]);
  const matches = report.findings.slice(0, 8).flatMap((f) => [...f.indices]);
  const unique = new Set(matches);
  expect(matches.length).toBeGreaterThan(unique.size);
  expect(report.findings.every((f) => f.indices.length > 0)).toBe(true);
  expect(new Set(report.review.indices)).toEqual(unique);
  expect(report.review.size).toBe(
    sum([...unique].map((i) => a.nodes[i].entry.allocatedBytes)),
  );
  expect([...unique].some((i) => a.nodes[i].category === "System")).toBe(false);
  expect(report.temporary.indices).toHaveLength(2);
  expect(report.hotspots.map((i) => a.nodes[i].entry.name)).toEqual([
    "Program Files",
    "Games",
  ]);
  const filters = {
    ...clearFilters,
    collection: { label: "Review", indices: unique },
  };
  expect(explore(a.nodes, a.root, filters).total).toBe(report.review.size);
  const cloned = structuredClone(report, { transfer: buffers(report) });
  expect(cloned.review.indices.length).toBe(unique.size);
  expect(report.review.indices.byteLength).toBe(0);
});
it("partitions modification ages at UTC boundaries and preserves unknown dates", async () => {
  expect(
    [0, 30, 31, 90, 91, 180, 181, 365, 366, 730, 731, null].map(ageIndex),
  ).toEqual([0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 6]);
  expect(daysOld("2025-03-02T00:00:00Z", captures[1])).toBe(30);
  for (const value of ["invalid", null, "2026-01-01"])
    expect(daysOld(value, captures[1])).toBeNull();
  const a = await sample(),
    report = intelligence(a, captures[1]);
  expect(sum(report.ages.map((b) => b.size))).toBe(a.used);
  expect(report.ages.reduce((s, b) => s + b.indices.length, 0)).toBe(
    a.files.length,
  );
  expect(report.ages[6].indices).toHaveLength(1);
});
it("compares signed folder and category deltas between captures", async () => {
  const before = await sample(captures[0]),
    after = await sample();
  const changes = growth(before, after);
  for (const rows of Object.values(changes)) {
    expect(sum(rows.map((r) => r.delta))).toBe(after.used! - before.used!);
    expect(rows.some((r) => r.delta! < 0)).toBe(true);
    expect(rows.some((r) => r.delta! > 0)).toBe(true);
  }
});
it("bounds arcs and conserves angular shares for wide and deep levels", async () => {
  for (const a of [
    await sample(),
    analyze(scenario(1000)),
    analyze(scenario(1000, "nested")),
  ]) {
    const { positive, total } = explore(a.nodes, a.root, clearFilters);
    const arcs = radial(positive);
    expect(arcs.length).toBeLessThanOrEqual(240);
    expect(sum(arcs.filter((s) => s.depth === 1).map((s) => s.bytes))).toBe(
      total,
    );
    for (const arc of arcs) {
      expect((arc.end - arc.start) / (Math.PI * 2)).toBeCloseTo(
        arc.bytes / total,
        9,
      );
      expect(path(arc)).not.toContain("NaN");
    }
  }
  expect(radial([])).toEqual([]);
});
