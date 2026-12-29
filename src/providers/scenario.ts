import { categories, type Drive, type FileEntry } from "../domain/model";
import { directory } from "../engine/analyze";

// One very wide level stresses both the map cap and the list window.
export function scenario(count: number): Drive {
  const files = Array.from({ length: count }, (_, i): FileEntry => {
    const bytes = 1024 * (1 + ((i * 7919) % 10000));
    return {
      kind: "file",
      id: "S/" + i,
      name: "Sample " + i + ".dat",
      category: categories[i % categories.length],
      logicalBytes: bytes,
      allocatedBytes: bytes,
      modifiedAt: "2025-03-01T00:00:00Z",
    };
  });
  return {
    letter: "S",
    name: "Synthetic",
    capacityBytes: 1e12,
    root: directory("S", "S:", files),
  };
}
