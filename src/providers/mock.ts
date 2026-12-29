import {
  categories,
  type FileEntry,
  type StorageProvider,
} from "../domain/model";
import { directory } from "../engine/analyze";
const folders = [
  "Program Files/Studio",
  "Games/Orbit",
  "Windows/System32",
  "Videos",
  "Pictures",
  "Users/Demo/Documents",
  "Downloads",
  "Backup",
];
const names = [
  "Studio Assets.bundle",
  "Orbit Worlds.pak",
  "resources.wim",
  "Mountain Escape 4K.mp4",
  "Summer Collection.tiff",
  "Design Portfolio.pdf",
  "Windows 11.iso",
  "Project Archive.zip",
];
const extensions = ["dll", "pak", "sys", "mov", "jpg", "pdf", "zip", "bak"];
const specs = [
  ["C", "Local Disk", 512, [94.6, 78.2, 62.4, 48.8, 36.5, 26.3, 18.7, 13.4]],
  ["D", "Data", 1000, [36, 102, 0, 264, 114, 38, 15, 41]],
  ["E", "USB Drive", 64, [0, 0, 0, 8, 5, 2, 1, 4]],
] as const;
export class MockStorageProvider implements StorageProvider {
  constructor(
    private seed = 42,
    private empty = false,
  ) {}
  async snapshot() {
    let state = this.seed;
    const random = () =>
      (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 2 ** 32;
    return {
      capturedAt: "2025-04-01T00:00:00Z",
      drives: specs.map(([letter, name, gb, sizes]) => {
        const root = directory(letter, letter + ":", []);
        if (!this.empty)
          categories.forEach((category, i) => {
            if (!sizes[i]) return;
            let remaining = Math.round(sizes[i] * 1e9);
            const files: FileEntry[] = [];
            function add(name: string, bytes: number) {
              files.push({
                kind: "file",
                id: letter + "/" + i + "/" + files.length,
                name,
                category,
                allocatedBytes: bytes,
                logicalBytes: bytes,
                modifiedAt: new Date(
                  Date.UTC(2025, 2, 1 + Math.floor(random() * 30)),
                ).toISOString(),
              });
              remaining -= bytes;
            }
            add(
              names[i],
              Math.round(
                Math.min(
                  remaining * 0.65,
                  [11.6, 18.4, 8, 14.2, 1.2, 0.3, 6, 9.1][i] * 1e9,
                ),
              ),
            );
            const count = [45, 24, 80, 20, 125, 100, 14, 10][i];
            for (let j = count; j > 0; j--)
              add(
                category +
                  " " +
                  String(j).padStart(3, "0") +
                  "." +
                  extensions[i],
                j === 1
                  ? remaining
                  : Math.min(
                      remaining,
                      Math.floor((remaining / j) * (0.6 + random() * 0.8)),
                    ),
              );
            if (category === "Documents")
              add(
                "Diseño & 日本語 — " + "Resumen anual ".repeat(10) + ".txt",
                0,
              );
            const parts = folders[i].split("/");
            let parent = root;
            for (const part of parts) {
              const existing = parent.children.find((c) => c.name === part);
              if (existing?.kind === "directory") parent = existing;
              else {
                const child = directory(parent.id + "/" + part, part, []);
                parent.children.push(child);
                parent = child;
              }
            }
            parent.children.push(...files);
          });
        function total(dir: typeof root): typeof root {
          return directory(
            dir.id,
            dir.name,
            dir.children.map((c) => (c.kind === "directory" ? total(c) : c)),
          );
        }
        return { letter, name, capacityBytes: gb * 1e9, root: total(root) };
      }),
    };
  }
}
