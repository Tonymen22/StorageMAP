import {
  type LoadOptions,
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
export const captures = [
  "2025-01-01T00:00:00Z",
  "2025-04-01T00:00:00Z",
] as const;
export type Capture = (typeof captures)[number];
// Deliberate matches and near misses. All identifiers are invented.
const extras: Record<number, [string, number, string, number | null][]> = {
  0: [["Studio Setup.msi", 820, "demo-studio", 120]],
  3: [["Coastline.mp4", 1800, "demo-film", 228]],
  4: [["Portrait.jpg", 12, "portrait-a", 14]],
  5: [
    ["Annual report.pdf", 42, "report-a", 530],
    ["Draft.tmp", 18, "scratch", 38],
  ],
  6: [
    ["Studio Setup.msi", 820, "demo-studio", 160],
    ["Project files.zip", 670, "demo-archive", 750],
    ["Preview.tmp", 240, "preview", 45],
    ["Annual report.pdf", 42, "report-b", 98],
  ],
  7: [
    ["Coastline copy.mp4", 1800, "demo-film", 480],
    ["Project files.zip", 670, "demo-archive", 500],
    ["Portrait.jpg", 12, "portrait-b", null],
    ["Studio Setup.msi", 820, "demo-studio", 365],
  ],
};
const specs = [
  ["C", "Local Disk", 512, [94.6, 78.2, 62.4, 48.8, 36.5, 26.3, 18.7, 13.4]],
  ["D", "Data", 1000, [36, 102, 0, 264, 114, 38, 15, 41]],
  ["E", "USB Drive", 64, [0, 0, 0, 8, 5, 2, 1, 4]],
] as const;
export class MockStorageProvider implements StorageProvider {
  constructor(
    private seed = 42,
    private empty = false,
    private capture: Capture = captures[1],
  ) {}
  async snapshot(options?: LoadOptions) {
    options?.signal?.throwIfAborted();
    const reference = Date.parse(this.capture);
    let state = this.seed;
    const random = () =>
      (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 2 ** 32;
    return {
      capturedAt: this.capture,
      drives: specs.map(([letter, name, gb, sizes], driveIndex) => {
        options?.signal?.throwIfAborted();
        const root = directory(letter, letter + ":", []);
        if (!this.empty)
          [
            "Applications",
            "Games",
            "System",
            "Videos",
            "Images",
            "Documents",
            "Downloads",
            "Other",
          ].forEach((label, i) => {
            if (!sizes[i]) return;
            let remaining = Math.round(
              sizes[i] *
                1e9 *
                (this.capture === captures[0]
                  ? [0.9, 1, 0.98, 0.74, 0.84, 0.95, 1.12, 1][i]
                  : 1),
            );
            const files: FileEntry[] = [];
            function add(
              name: string,
              bytes: number,
              hash?: string,
              days: number | null = 1 + Math.floor(random() ** 2 * 730),
            ) {
              files.push({
                kind: "file",
                id: letter + "/" + i + "/" + files.length,
                name,
                syntheticHash:
                  hash ?? "unique-" + letter + "-" + i + "-" + files.length,
                allocatedBytes: bytes,
                logicalBytes: bytes,
                modifiedAt:
                  days === null
                    ? null
                    : new Date(reference - days * 86400000).toISOString(),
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
            if (letter === "C")
              for (const [name, mb, hash, days] of extras[i] ?? [])
                add(name, mb * 1e6, hash, days);
            const count = [45, 24, 80, 20, 125, 100, 14, 10][i];
            for (let j = count; j > 0; j--)
              add(
                label + " " + String(j).padStart(3, "0") + "." + extensions[i],
                j === 1
                  ? remaining
                  : Math.min(
                      remaining,
                      Math.floor((remaining / j) * (0.6 + random() * 0.8)),
                    ),
              );
            if (label === "Documents")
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
        options?.onProgress?.(driveIndex + 1, specs.length);
        return { letter, name, capacityBytes: gb * 1e9, root: total(root) };
      }),
    };
  }
}
