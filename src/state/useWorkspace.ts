import { useState } from "react";
import { type Directory, type Snapshot, type Category } from "../domain/model";
export const pages = [
  "Overview",
  "Storage Explorer",
  "File Categories",
  "Largest Files",
  "Settings",
  "About",
] as const;
export type Page = (typeof pages)[number];
export function useWorkspace(snapshot: Snapshot) {
  const [page, setPage] = useState<Page>("Overview");
  const [drive, setDrive] = useState(snapshot.drives[0]);
  const [trail, setTrail] = useState<Directory[]>([]);
  const [filter, setFilter] = useState<Category>();
  const [dark, setDark] = useState(false);
  function go(next: Page) {
    setPage(next);
    setTrail([]);
    setFilter(undefined);
    window.scrollTo(0, 0);
  }
  return {
    page,
    go,
    drive,
    select: (d: typeof drive) => {
      setDrive(d);
      go(page === "Settings" || page === "About" ? "Overview" : page);
    },
    trail,
    setTrail,
    filter,
    setFilter,
    dark,
    toggle: () => setDark(!dark),
  };
}
