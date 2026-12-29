import type { Analysis, NodeInfo } from "./analyze";
import { sum } from "./analyze";

export const ages = [
  "Up to 30 days",
  "31–90 days",
  "91–180 days",
  "181–365 days",
  "1–2 years",
  "Over 2 years",
  "Unknown date",
];
export function daysOld(modified: string | null, reference: string | null) {
  const elapsed =
    modified && reference
      ? (Date.parse(reference) - Date.parse(modified)) / 86400000
      : NaN;
  return Number.isFinite(elapsed) && elapsed >= 0 ? Math.floor(elapsed) : null;
}
export function ageIndex(days: number | null) {
  if (days === null) return 6;
  return [30, 90, 180, 365, 730, Infinity].findIndex((end) => days <= end);
}

export const rules = [
  [
    "Duplicate files",
    "Matching synthetic hash and logical size. Keep at least one copy.",
  ],
  ["Old downloads", "Files in Downloads modified more than 90 days ago."],
  [
    "Temporary files",
    "Names ending in .tmp or .temp, or starting with ~$. Check for active use.",
  ],
  [
    "Installers",
    "Windows setup packages (.msi, .msix or setup/install executables).",
  ],
  ["ISO images", "Disk images with an .iso extension."],
  ["Compressed files", "Archives ending in .zip, .7z, .rar, .gz or .tar."],
  ["Large files", "Individual files occupying at least 5 GB."],
  ["Older files", "Last modified more than 365 days before capture."],
  [
    "Storage hotspots",
    "Top-level folders with at least 20% of the drive’s used space.",
  ],
] as const;
export type Bucket = {
  label: string;
  indices: Uint32Array<ArrayBuffer>;
  size: number | null;
};
function bucket(label: string, nodes: NodeInfo[]): Bucket {
  return {
    label,
    indices: Uint32Array.from(nodes, (n) => n.start),
    size: sum(nodes.map((n) => n.entry.allocatedBytes)),
  };
}
export function duplicateGroups(files: NodeInfo[]) {
  const byContent = new Map<string, NodeInfo[]>();
  for (const node of files) {
    const f = node.entry;
    if (
      f.kind !== "file" ||
      !f.syntheticHash?.trim() ||
      f.logicalBytes === null
    )
      continue;
    const key = f.syntheticHash + "#" + f.logicalBytes;
    const group = byContent.get(key);
    if (group) group.push(node);
    else byContent.set(key, [node]);
  }
  return [...byContent.values()].filter((group) => group.length > 1);
}

export function intelligence(
  data: Analysis,
  reference: string | null,
  progress: (pct: number) => void = () => {},
) {
  const groups = duplicateGroups(data.files);
  const duplicates = new Set(groups.flat());
  const bands = ages.map(() => [] as NodeInfo[]);
  const matches = rules.map(() => [] as NodeInfo[]);
  const candidates = new Set<NodeInfo>();
  const temporary: NodeInfo[] = [];
  const hotspots = data.root.children.filter(
    (n) =>
      n.entry.kind === "directory" &&
      data.used &&
      (n.entry.allocatedBytes ?? 0) >= 0.2 * data.used,
  );
  const concentrated = new Set(hotspots);
  progress(40);
  for (const [i, node] of data.files.entries()) {
    const f = node.entry;
    const days = daysOld(f.modifiedAt, reference);
    bands[ageIndex(days)].push(node);
    // Protected system files stay visible in age and folder accounting only.
    const system = node.category === "System";
    const tests = [
      duplicates.has(node),
      node.category === "Downloads" && days !== null && days > 90,
      /\.(tmp|temp)$|^~\$/i.test(f.name),
      /\.(msi|msix)$|(?:setup|install).*\.exe$/i.test(f.name),
      node.extension === "iso",
      /^(zip|7z|rar|gz|tar)$/.test(node.extension),
      (f.allocatedBytes ?? 0) >= 5e9,
      days !== null && days > 365,
    ];
    if (!system) {
      tests.forEach((ok, k) => {
        if (ok) {
          matches[k].push(node);
          candidates.add(node);
        }
      });
      if (tests[2] && days !== null && days > 30) temporary.push(node);
    }
    let parent = node.parent;
    while (parent?.parent && parent.parent !== data.root)
      parent = parent.parent;
    if (parent && concentrated.has(parent)) matches[8].push(node);
    if (i % 2048 === 0) progress(40 + Math.floor((55 * i) / data.files.length));
  }
  return {
    findings: matches.map((items, i) => bucket(rules[i][0], items)),
    review: bucket("Unique review files", [...candidates]),
    temporary: bucket("Older temporary files", temporary),
    hotspots: hotspots.map((n) => n.start),
    ages: bands.map((items, i) => bucket(ages[i], items)),
    duplicates: groups.map((group) => group.map((n) => n.start)),
  };
}
export type Report = ReturnType<typeof intelligence>;
export function growth(before: Analysis, after: Analysis) {
  function compare(
    previous: Map<string, number | null>,
    current: Map<string, number | null>,
  ) {
    return [...new Set([...previous.keys(), ...current.keys()])].map(
      (label) => {
        const a = previous.has(label) ? previous.get(label)! : 0;
        const b = current.has(label) ? current.get(label)! : 0;
        return {
          label,
          before: a,
          after: b,
          delta: a === null || b === null ? null : b - a,
        };
      },
    );
  }
  const folders = (a: Analysis) =>
    new Map(
      a.root.children
        .filter((n) => n.entry.kind === "directory")
        .map((n) => [n.entry.name, n.entry.allocatedBytes]),
    );
  const categories = (a: Analysis) =>
    new Map(a.groups.map((g) => [g.category, g.size]));
  return {
    folders: compare(folders(before), folders(after)),
    categories: compare(categories(before), categories(after)),
  };
}

export function buffers(report: Report) {
  return [
    ...report.findings,
    ...report.ages,
    report.review,
    report.temporary,
  ].map((bucket) => bucket.indices.buffer);
}
