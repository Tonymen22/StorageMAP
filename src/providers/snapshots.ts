import type { LoadOptions, Snapshot, StorageProvider } from "../domain/model";
import { MockStorageProvider, captures } from "./mock";

export const MAX_BYTES = 512000;
export function exportDemo(snapshot: Snapshot) {
  return JSON.stringify({
    schemaVersion: 1,
    source: "StorageMAP-demo",
    snapshot,
  });
}

function invalid(): never {
  throw Error("Only unchanged StorageMAP demo exports are accepted.");
}

// Use the generated reference as a strict allowlist, including every key,
// path, timestamp, hash, file size and directory aggregate. Never adopt input objects.
function validate(
  input: unknown,
  reference: unknown,
  ids: Set<string>,
  depth = 0,
): void {
  if (depth > 24) invalid();
  if (Object.is(input, reference)) return;
  if (
    !input ||
    !reference ||
    typeof input !== "object" ||
    typeof reference !== "object" ||
    Array.isArray(input) !== Array.isArray(reference)
  )
    invalid();
  const keys = Object.keys(reference);
  if (Object.keys(input).length !== keys.length) invalid();
  if ("id" in input) {
    if (typeof input.id !== "string" || ids.has(input.id) || ids.size >= 3000)
      invalid();
    ids.add(input.id);
  }
  for (const key of keys) {
    if (!Object.hasOwn(input, key)) invalid();
    const value = (input as Record<string, unknown>)[key];
    if (
      key.endsWith("Bytes") &&
      value !== null &&
      (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0)
    )
      invalid();
    validate(
      value,
      (reference as Record<string, unknown>)[key],
      ids,
      depth + 1,
    );
  }
}
export class SnapshotStorageProvider implements StorageProvider {
  constructor(private text: string) {}
  async snapshot(options?: LoadOptions): Promise<Snapshot> {
    options?.signal?.throwIfAborted();
    if (
      this.text.length > MAX_BYTES ||
      new TextEncoder().encode(this.text).length > MAX_BYTES
    )
      invalid();
    const input = JSON.parse(this.text);
    const capture = captures.find((c) => c === input?.snapshot?.capturedAt);
    if (!capture || input?.schemaVersion !== 1) invalid();
    const snapshot = await new MockStorageProvider(42, false, capture).snapshot(
      options,
    );
    options?.signal?.throwIfAborted();
    validate(
      input,
      { schemaVersion: 1, source: "StorageMAP-demo", snapshot },
      new Set(),
    );
    return snapshot;
  }
}
