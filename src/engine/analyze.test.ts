import { expect, it } from "vitest";
import { MockStorageProvider } from "../providers/mock";
import { type Directory } from "../domain/model";
import { analyze, format, sum } from "./analyze";
const sample = (seed = 42, empty = false) =>
  new MockStorageProvider(seed, empty).snapshot();
it("repeats the same seed and varies other seeds", async () => {
  expect(await sample()).toEqual(await sample());
  expect(await sample(7)).not.toEqual(await sample());
});
it("conserves both byte counts at every level", async () => {
  function check(dir: Directory) {
    for (const key of ["logicalBytes", "allocatedBytes"] as const)
      expect(dir[key]).toBe(dir.children.reduce((acc, c) => acc + c[key]!, 0));
    for (const child of dir.children)
      if (child.kind === "directory") check(child);
  }
  const { drives } = await sample();
  expect(drives.map((d) => d.capacityBytes)).toEqual([512e9, 1e12, 64e9]);
  for (const d of drives) {
    check(d.root);
    const { files, groups, free, used } = analyze(d);
    expect(sum(groups.map((g) => g.size))).toBe(used);
    expect(sum(files.map((f) => f.entry.allocatedBytes))).toBe(used);
    expect(free! + used!).toBe(d.capacityBytes);
    expect(
      files.every(
        (f, i) =>
          Number.isSafeInteger(f.entry.allocatedBytes) &&
          f.entry.allocatedBytes! >= 0 &&
          (!i || files[i - 1].entry.allocatedBytes! >= f.entry.allocatedBytes!),
      ),
    ).toBe(true);
  }
});
it("preserves nested Unicode and zero byte entries", async () => {
  const { files } = analyze((await sample()).drives[0]);
  const zero = files.find((f) => f.entry.logicalBytes === 0)!;
  expect(zero.entry.name.length).toBeGreaterThan(120);
  expect(zero.entry.name).toContain("& 日本語");
  expect(zero.path).toBe("C:\\Users\\Demo\\Documents\\");
});
it("supports empty drives", async () => {
  for (const drive of (await sample(1, true)).drives)
    expect(analyze(drive)).toMatchObject({
      used: 0,
      free: drive.capacityBytes,
      files: [],
    });
});
it("keeps unknowns separate from zero", async () => {
  const d = (await sample()).drives[0];
  expect(analyze({ ...d, capacityBytes: null }).free).toBeNull();
  expect(sum([0, null])).toBeNull();
  expect([null, 0, 1e9, 1e12].map(format)).toEqual([
    "Unknown",
    "0 B",
    "1 GB",
    "1 TB",
  ]);
});
it("rejects impossible capacity", async () => {
  const d = (await sample()).drives[0];
  expect(() => analyze({ ...d, capacityBytes: 1 })).toThrow("over capacity");
});
