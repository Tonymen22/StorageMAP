import type { Drive, FileEntry, Directory } from "../domain/model";
import { directory } from "../engine/analyze";

// Preserve the Sprint 01 wide workload. The nested variant has the same number of leaves.
export function scenario(
  count: number,
  profile: "wide" | "nested" = "wide",
): Drive {
  const files = Array.from({ length: count }, (_, i): FileEntry => {
    const bytes = 1024 * (1 + ((i * 7919) % 10000));
    if (profile === "nested") {
      const pair = i % 100 < 2;
      const size = pair
        ? 42000000
        : i % 67 === 0
          ? 0
          : i % 997 === 0
            ? 6e9
            : Math.floor(1024 * (1 + ((i * 7919) % 500) ** 2));
      return {
        kind: "file",
        id: "S/" + i,
        name:
          (i % 41 === 0 ? "Diseño 日本語 " : "Sample ") +
          i +
          (i % 11 ? ".jpg" : ".zip"),
        syntheticHash: pair ? "pair-" + Math.floor(i / 100) : "unique-" + i,
        logicalBytes: size,
        allocatedBytes: size,
        modifiedAt: i % 31 === 0 ? null : "2023-06-03T00:00:00Z",
      };
    }
    return {
      kind: "file",
      id: "S/" + i,
      name: "Sample " + i + ".dat",
      logicalBytes: bytes,
      allocatedBytes: bytes,
      modifiedAt: "2025-03-01T00:00:00Z",
    };
  });
  let children: Directory["children"] = files;
  if (profile === "nested") {
    const folders: Directory[] = [];
    for (let i = 0; i < files.length; i += 250)
      folders.push(
        directory("batch-" + i, "Batch " + i, files.slice(i, i + 250)),
      );
    children = folders;
    for (const [i, name] of [
      ...Array.from({ length: 16 }, (_, k) => "Projects " + k),
      "Downloads",
      "Demo",
      "Users",
    ].entries())
      children = [directory("depth-" + i, name, children)];
  }
  return {
    letter: "S",
    name: "Synthetic",
    capacityBytes: profile === "wide" ? 1e12 : 2e13,
    root: directory("S", "S:", children),
  };
}
