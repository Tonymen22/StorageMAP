import {
  LayoutDashboard,
  FolderOpen,
  ChartPie,
  Files,
  Settings,
  Info,
  HardDrive,
  Usb,
  Sun,
  Moon,
  ShieldCheck,
  ArrowRight,
  Folder,
  ChevronRight,
  Boxes,
  Gamepad2,
  Monitor,
  Film,
  Image,
  FileText,
  Download,
  Archive,
  Layers,
  ChevronDown,
  Check,
} from "lucide-react";
import { categories, type Snapshot, type Directory } from "../domain/model";
import { analyze, format } from "../engine/analyze";
import { pages, useWorkspace } from "../state/useWorkspace";
import { Ring, colors } from "../visualizations/Ring";
const icons = [LayoutDashboard, FolderOpen, ChartPie, Files, Settings, Info];
const types = [
  Boxes,
  Gamepad2,
  Monitor,
  Film,
  Image,
  FileText,
  Download,
  Archive,
];
export function App({ snapshot }: { snapshot: Snapshot }) {
  const {
    page,
    go,
    drive,
    select,
    trail,
    setTrail,
    filter,
    setFilter,
    dark,
    toggle,
  } = useWorkspace(snapshot);
  const data = analyze(drive);
  const { files, groups, used, free, capacity } = data;
  const current = trail.at(-1) ?? drive.root;
  const overview = page === pages[0],
    explorer = page === pages[1],
    breakdown = page === pages[2];
  const rows = overview
    ? files.slice(0, 5)
    : explorer
      ? current.children
      : files.filter((f) => !filter || f.category === filter);
  function nav(i: number) {
    const Icon = icons[i];
    return (
      <button
        key={i}
        aria-current={page === pages[i] ? "page" : undefined}
        onClick={() => go(pages[i])}
      >
        <Icon />
        {pages[i]}
      </button>
    );
  }
  function open(dir: Directory) {
    setTrail([...trail, dir]);
  }
  const DriveIcon = drive.letter === "E" ? Usb : HardDrive;
  return (
    <div className={"app " + (dark ? "dark" : "")}>
      <aside>
        <div className="brand">
          <span>
            <Layers />
          </span>
          StorageMAP
        </div>
        <nav>{[0, 1, 2, 3].map(nav)}</nav>
        <div className="drives">
          <h3>Drives</h3>
          {snapshot.drives.map((d) => {
            const Icon = d.letter === "E" ? Usb : HardDrive;
            return (
              <button
                key={d.letter}
                aria-pressed={drive === d}
                onClick={() => select(d)}
              >
                <Icon />
                <span>
                  {d.name} ({d.letter}:)
                  <span className="bar">
                    <i
                      style={{
                        width:
                          ((d.root.allocatedBytes ?? 0) /
                            (d.capacityBytes || 1)) *
                            100 +
                          "%",
                      }}
                    />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
        <nav className="bottom">{[4, 5].map(nav)}</nav>
      </aside>
      <div className="workspace">
        <header>
          <label>
            <DriveIcon />
            <select
              aria-label="Select drive"
              value={drive.letter}
              onChange={(e) =>
                select(
                  snapshot.drives.find((d) => d.letter === e.target.value)!,
                )
              }
            >
              {snapshot.drives.map((d) => (
                <option key={d.letter} value={d.letter}>
                  {d.name} ({d.letter}:)
                </option>
              ))}
            </select>
            <ChevronDown />
          </label>
          <div className="demo">
            <ShieldCheck />
            Demo Mode
          </div>
          <button
            className="theme"
            onClick={toggle}
            aria-label={"Use " + (dark ? "light" : "dark") + " theme"}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </header>
        <main>
          <h1>{page}</h1>
          {(overview || breakdown) && (
            <section className="hero">
              <Ring data={data} />
              <div className="summary">
                <div className="usage">
                  <b>{format(used)}</b> of {format(capacity)} used
                </div>
                <p>{format(free)} available</p>
                <div className="groups">
                  {groups.map(({ category, size }, i) => (
                    <button
                      key={category}
                      aria-pressed={filter === category}
                      onClick={() => {
                        go("File Categories");
                        setFilter(filter === category ? undefined : category);
                      }}
                    >
                      <i style={{ background: colors[i] }} />
                      {category}
                      <b>{format(size)}</b>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}
          {(overview || explorer || breakdown || page === "Largest Files") && (
            <section className="list">
              <div className="heading">
                {explorer ? (
                  <div className="crumbs">
                    {[drive.root, ...trail].map((dir, i) => (
                      <button
                        key={i}
                        onClick={() => setTrail(trail.slice(0, i))}
                      >
                        {dir.name}
                        <ChevronRight />
                      </button>
                    ))}
                  </div>
                ) : (
                  <h2>
                    {breakdown
                      ? (filter ?? "All categories")
                      : overview
                        ? "Largest Files"
                        : "All files"}
                  </h2>
                )}
                {overview ? (
                  <button className="link" onClick={() => go("Largest Files")}>
                    View all <ArrowRight />
                  </button>
                ) : filter ? (
                  <button className="link" onClick={() => setFilter(undefined)}>
                    Show all
                  </button>
                ) : (
                  <small>{rows.length} items</small>
                )}
              </div>
              <div className="row labels">
                <span>Name</span>
                <span>{explorer ? "Type" : "Location"}</span>
                <span>Size ↓</span>
              </div>
              {[...rows]
                .sort(
                  (a, b) => (b.allocatedBytes ?? -1) - (a.allocatedBytes ?? -1),
                )
                .map((item) => {
                  const i =
                    item.kind === "directory"
                      ? -1
                      : categories.indexOf(item.category);
                  const Icon = types[i] ?? Folder;
                  const location =
                    "path" in item
                      ? String(item.path)
                      : item.kind === "directory"
                        ? "Folder"
                        : item.category;
                  const content = (
                    <>
                      <span>
                        <em style={{ color: colors[i] ?? "var(--accent)" }}>
                          <Icon />
                        </em>
                        <span title={item.name}>{item.name}</span>
                      </span>
                      <span title={location}>{location}</span>
                      <span>{format(item.allocatedBytes)}</span>
                    </>
                  );
                  return item.kind === "directory" ? (
                    <button
                      className="row"
                      key={item.name}
                      onClick={() => open(item)}
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="row" key={location + item.name}>
                      {content}
                    </div>
                  );
                })}
              {!rows.length && <p className="empty">No files here</p>}
            </section>
          )}
          {page === "Settings" && (
            <section className="copy">
              <h2>Appearance</h2>
              <p>Choose a theme for this session.</p>
              <button onClick={toggle}>
                {dark ? <Sun /> : <Moon />}Switch to {dark ? "light" : "dark"}{" "}
                mode
              </button>
            </section>
          )}
          {page === "About" && (
            <section className="copy">
              <h2>StorageMAP 0.1.0</h2>
              <p>
                Explore simulated Windows drives. All names, sizes and dates are
                fictional.
              </p>
              <p>
                Sizes show allocated space in decimal units. Real scans and file
                operations are unavailable.
              </p>
            </section>
          )}
        </main>
      </div>
      <footer>
        <Check />
        Demo Mode · No access to real storage
        <span>
          {files.length} files · {format(free)} free
        </span>
      </footer>
    </div>
  );
}
