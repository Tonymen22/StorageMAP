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
  syntheticHash?: string;
  mime?: string;
  system?: boolean;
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
export interface LoadOptions {
  signal?: AbortSignal;
  onProgress?: (completed: number, total: number) => void;
}
export interface StorageProvider {
  snapshot(options?: LoadOptions): Promise<Snapshot>;
  batches?(
    options?: LoadOptions,
  ): AsyncIterable<readonly (FileEntry | Directory)[]>;
}
