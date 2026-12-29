import type { Category, FileEntry } from "../domain/model";

export function extension(name: string) {
  const dot = name.lastIndexOf(".");
  return dot > 0
    ? name
        .slice(dot + 1)
        .normalize()
        .toLowerCase()
    : "";
}

type Rule = {
  category: Category;
  test: (file: FileEntry, path: string, ext: string) => boolean;
};
const rules: Rule[] = [
  {
    category: "System",
    test: (f, p, e) => !!f.system || /\\windows\\/.test(p) || e === "sys",
  },
  { category: "Downloads", test: (_, p) => p.includes("\\downloads\\") },
  {
    category: "Games",
    test: (_, p, e) => p.includes("\\games\\") || e === "pak",
  },
  {
    category: "Applications",
    test: (_, p, e) =>
      p.includes("\\program files\\") ||
      ["exe", "msi", "dll", "bundle"].includes(e),
  },
  {
    category: "Images",
    test: (f, _, e) =>
      f.mime?.startsWith("image/") ||
      ["png", "jpg", "jpeg", "tiff", "webp"].includes(e),
  },
  {
    category: "Videos",
    test: (f, _, e) =>
      f.mime?.startsWith("video/") || ["mp4", "mov", "mkv"].includes(e),
  },
  {
    category: "Documents",
    test: (f, _, e) =>
      /^readme(\.|$)/i.test(f.name) ||
      ["txt", "pdf", "docx", "xlsx"].includes(e),
  },
];
export function classify(
  file: FileEntry,
  path: string,
  ext = extension(file.name),
): Category {
  const normalized = path.normalize().toLowerCase();
  return rules.find((r) => r.test(file, normalized, ext))?.category ?? "Other";
}
