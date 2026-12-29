export const categories = [
  "Applications",
  "Games",
  "System",
  "Videos",
  "Images",
  "Documents",
  "Downloads",
  "Other",
] as const;
export type Category = (typeof categories)[number];
interface Entry {
  readonly id: string;
  name: string;
  modifiedAt: string | null;
  logicalBytes: number | null;
  allocatedBytes: number | null;
}
export interface FileEntry extends Entry {
  kind: "file";
  category: Category;
}
export interface Directory extends Entry {
  kind: "directory";
  children: (Directory | FileEntry)[];
}
export interface Drive {
  letter: string;
  name: string;
  capacityBytes: number | null;
  root: Directory;
}
export interface Snapshot {
  capturedAt: string | null;
  drives: Drive[];
}
export interface StorageProvider {
  snapshot(): Promise<Snapshot>;
}
