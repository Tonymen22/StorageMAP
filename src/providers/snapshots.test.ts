import { expect, it } from "vitest";
import { exportDemo, SnapshotStorageProvider, MAX_BYTES } from "./snapshots";
import { captures, MockStorageProvider } from "./mock";
import type { Snapshot } from "../domain/model";
it("round trips both generated snapshots through the versioned envelope", async () => {
  for (const date of captures) {
    const demo = await new MockStorageProvider(42, false, date).snapshot();
    const text = exportDemo(demo);
    expect(new TextEncoder().encode(text).length).toBeLessThan(MAX_BYTES);
    expect(await new SnapshotStorageProvider(text).snapshot()).toEqual(demo);
  }
});
it("rejects malformed, oversized, deep, forged, mistyped and inconsistent snapshots", async () => {
  const demo = await new MockStorageProvider().snapshot();
  const text = exportDemo(demo);
  for (const invalid of [
    "{",
    "[]",
    "null",
    " ".repeat(MAX_BYTES + 1),
    text.replace('"schemaVersion":1', '"schemaVersion":2'),
    text.replace('"snapshot":', '"__proto__":{},"snapshot":'),
    text.replace(
      '"root":',
      '"root":' + "[".repeat(80) + "0" + "]".repeat(80) + ',"unknown":',
    ),
    text.replace('"name":"Local Disk"', '"name":7'),
    text.replace("unique-C-0-0", "forged"),
  ]) {
    await expect(
      new SnapshotStorageProvider(invalid).snapshot(),
    ).rejects.toThrow();
  }
  for (const mutate of [
    (s: Snapshot) => (s.drives[0].root.allocatedBytes = 1),
    (s: Snapshot) => (s.drives[0].capacityBytes = -1),
    (s: Snapshot) => (s.drives[0].root.children[0].logicalBytes = 1.5),
    (s: Snapshot) =>
      s.drives[0].root.children.push(s.drives[0].root.children[0]),
    (s: Snapshot) => Object.assign(s.drives[1].root, { id: "C" }),
    (s: Snapshot) => (s.drives[0].root.name = "Company"),
    (s: Snapshot) => (s.drives[0].root.modifiedAt = "wrong"),
    (s: Snapshot) =>
      (s.drives[0].root.allocatedBytes = Number.MAX_SAFE_INTEGER + 1),
  ]) {
    const bad = structuredClone(demo);
    mutate(bad);
    await expect(
      new SnapshotStorageProvider(exportDemo(bad)).snapshot(),
    ).rejects.toThrow();
  }
});
it("cancels at provider boundaries and reports progress", async () => {
  const c = new AbortController();
  const seen: number[] = [];
  await expect(
    new MockStorageProvider().snapshot({
      signal: c.signal,
      onProgress: (n) => {
        seen.push(n);
        c.abort();
      },
    }),
  ).rejects.toThrow();
  expect(seen).toEqual([1]);
  await expect(
    new SnapshotStorageProvider("{}").snapshot({ signal: c.signal }),
  ).rejects.toThrow();
});
