import { useEffect, useRef } from "react";
import {
  LayoutGrid,
  Lightbulb,
  Copy,
  Clock3,
  Camera,
  Disc3,
  FolderOpen,
  Files,
  Settings,
  Info,
  HardDrive,
  Usb,
  Sun,
  Moon,
  ShieldCheck,
  ChevronRight,
  ChevronDown,
  ArrowUp,
  ArrowRight,
  ChartPie,
  List,
  PanelsTopLeft,
  Search,
  SlidersHorizontal,
  ArrowDownWideNarrow,
  FileType,
  FolderSearch,
  PanelLeft,
  X,
  CheckCircle2,
} from "lucide-react";
import { categories, type Category, type Snapshot } from "../domain/model";
import { format } from "../engine/analyze";
import { clearFilters, sorts, trail, type Sort } from "../engine/explore";
import {
  pages,
  modes,
  useWorkspace,
  type Workspace,
} from "../state/useWorkspace";
import { TreeMap } from "../visualizations/TreeMap";
import { EntryList } from "./EntryList";
import { Details, Distribution } from "./Details";

import { Sunburst } from "../visualizations/Sunburst";
import { Intelligence } from "./Intelligence";
const icons = [
  LayoutGrid,
  FolderOpen,
  Files,
  Lightbulb,
  Copy,
  Clock3,
  Camera,
  Settings,
  Info,
];
const views = [PanelsTopLeft, List, Disc3, ChartPie];

function Sidebar({
  ws,
  snapshot,
  close,
}: {
  ws: Workspace;
  snapshot: Snapshot;
  close: () => void;
}) {
  function nav(i: number) {
    const Icon = icons[i];
    return (
      <button
        key={i}
        aria-current={ws.page === pages[i] ? "page" : undefined}
        onClick={() => {
          ws.go(pages[i]);
          close();
        }}
      >
        <Icon />
        {pages[i]}
      </button>
    );
  }
  return (
    <aside>
      <div className="brand">
        <svg viewBox="0 0 36 36" aria-hidden="true">
          <path fill="#214ed6" d="M2 23 18 15 34 23 34 27 18 35 2 27Z" />
          <path fill="#5286fc" d="M2 16 18 8 34 16 34 20 18 28 2 20Z" />
          <path fill="#8bbaff" d="M2 9 18 1 34 9 34 13 18 21 2 13Z" />
          <path fill="#376af4" d="M2 9 18 1 34 9 18 17Z" />
        </svg>
        Storage<span>MAP</span>
        <button
          className="mobile"
          aria-label="Close navigation"
          onClick={close}
        >
          <X />
        </button>
      </div>
      <nav aria-label="Workspace">{[0, 1, 2].map(nav)}</nav>
      <nav className="analysis-nav" aria-label="Analysis">
        <h3>Analysis</h3>
        {[3, 4, 5, 6].map(nav)}
      </nav>
      <div className="drives">
        <h3>Drives</h3>
        {snapshot.drives.map((d) => {
          const Icon = d.letter === "E" ? Usb : HardDrive;
          const used = d.root.allocatedBytes;
          return (
            <button
              key={d.letter}
              aria-pressed={ws.drive === d}
              onClick={() => {
                ws.select(d);
                close();
              }}
            >
              <Icon />
              <span>
                {d.name} ({d.letter}:)
                <span className="meter">
                  {d.capacityBytes && used !== null ? (
                    <i
                      style={{ width: (used / d.capacityBytes) * 100 + "%" }}
                    />
                  ) : null}
                </span>
                <small>
                  {format(used)} of {format(d.capacityBytes)}
                </small>
              </span>
            </button>
          );
        })}
      </div>
      <nav className="bottom" aria-label="Preferences">
        {[7, 8].map(nav)}
      </nav>
    </aside>
  );
}
function Tools({ ws }: { ws: Workspace }) {
  const search = useRef<HTMLInputElement>(null);
  const { filters, filter, sort, setSort } = ws;
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.defaultPrevented ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (e.key === "/") {
        e.preventDefault();
        search.current?.focus();
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  return (
    <div className="tools">
      <label className="search">
        <Search />
        <input
          ref={search}
          type="search"
          aria-keyshortcuts="/"
          aria-label="Search files and folders"
          placeholder="Search files and folders"
          value={filters.name}
          onChange={(e) => filter({ name: e.target.value })}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              filter({ name: "" });
              e.preventDefault();
            }
          }}
        />
        {!filters.name && <kbd>/</kbd>}
      </label>
      <label>
        <SlidersHorizontal />
        <select
          aria-label="Category"
          value={filters.category}
          onChange={(e) =>
            filter({ category: e.target.value as Category | "" })
          }
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <ChevronDown />
      </label>
      <label>
        <FileType />
        <select
          aria-label="Extension"
          value={filters.extension}
          onChange={(e) => filter({ extension: e.target.value })}
        >
          <option value="">Extension</option>
          {ws.data.extensions.map((c) => (
            <option key={c} value={c}>
              .{c}
            </option>
          ))}
        </select>
        <ChevronDown />
      </label>
      <label>
        <ArrowDownWideNarrow />
        <select
          title="Sort in list view"
          aria-label="Sort by"
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as Sort);
            if (ws.page === "Storage Explorer") ws.setMode("List");
          }}
        >
          {sorts.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <ChevronDown />
      </label>
    </div>
  );
}

function Explorer({ ws }: { ws: Workspace }) {
  const { mode, rows, results, setMode, activate, selected } = ws;
  const list = mode === "List" || ws.page === "Largest Files";
  const distribution = mode === "Categories" && !list;
  const showList = () => setMode("List");
  return (
    <>
      <Tools ws={ws} />
      <div className="status" role="status">
        {ws.filters.collection && <b>{ws.filters.collection.label}</b>}
        {selected && (
          <span className="selection">
            Selected {selected.entry.name} ·{" "}
            {format(selected.entry.allocatedBytes)}
          </span>
        )}
        <span>
          {rows.length.toLocaleString("en-US")}{" "}
          {results.recursive ? "results" : "items"} · {format(results.total)}{" "}
          {results.unmapped ? "mapped" : ""}
        </span>
        {rows.length > 0 &&
          (ws.filters.collection ||
            ws.filters.name ||
            ws.filters.extension ||
            ws.filters.category) && (
            <button className="link" onClick={() => ws.filter(clearFilters)}>
              Clear filters <X />
            </button>
          )}
        {!list && !!results.unmapped && (
          <button className="link" onClick={showList}>
            {results.unmapped} zero or unknown in list
          </button>
        )}
        {!list && !!results.covered && <span>Nested matches counted once</span>}
      </div>
      {!rows.length ? (
        <section className="empty">
          <FolderSearch />
          <h2>{results.recursive ? "No results" : "This folder is empty"}</h2>
          {(ws.filters.collection ||
            ws.filters.name ||
            ws.filters.category ||
            ws.filters.extension) && (
            <button className="action" onClick={() => ws.filter(clearFilters)}>
              Clear filters
            </button>
          )}
        </section>
      ) : distribution ? (
        <Distribution ws={ws} />
      ) : (
        <div className="split">
          {list ? (
            <EntryList rows={rows} selected={selected} activate={activate} />
          ) : results.positive.length && mode === "Sunburst" ? (
            <Sunburst ws={ws} />
          ) : results.positive.length ? (
            <TreeMap
              positive={results.positive}
              total={results.total}
              activate={activate}
              selected={selected}
              showList={showList}
            />
          ) : (
            <section className="empty">
              <h2>No positive sizes to map</h2>
              <button className="action" onClick={showList}>
                View list
              </button>
            </section>
          )}
          <Details ws={ws} />
        </div>
      )}
    </>
  );
}

export function App({ snapshot: initial }: { snapshot: Snapshot }) {
  const ws = useWorkspace(initial);
  const snapshot = ws.snapshot;
  const { page, drive, folder, mode, setMode, dark, toggle, open } = ws;
  const explorer = page === "Storage Explorer";
  const menu = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const crumbs = useRef<HTMLElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    if (crumbs.current) crumbs.current.scrollLeft = crumbs.current.scrollWidth;
  }, [folder, page]);
  return (
    <div className={"app" + (dark ? " dark" : "")}>
      <Sidebar ws={ws} snapshot={snapshot} close={() => {}} />
      <dialog ref={menu} aria-label="Navigation">
        <Sidebar
          ws={ws}
          snapshot={snapshot}
          close={() => menu.current?.close()}
        />
      </dialog>
      <div className="workspace">
        <header>
          <button
            className="mobile menu"
            aria-label="Open navigation"
            onClick={() => menu.current?.showModal()}
          >
            <PanelLeft />
          </button>
          <nav ref={crumbs} className="crumbs" aria-label="Breadcrumb">
            {explorer && (
              <button
                className="up"
                aria-label="Up one level"
                disabled={!folder.parent}
                onClick={() => open(folder.parent!)}
              >
                <ArrowUp />
              </button>
            )}
            {trail(explorer ? folder : ws.data.root).map((n, i) => (
              <button
                key={n.entry.id}
                aria-current={n === folder && explorer ? "location" : undefined}
                onClick={() => open(n)}
              >
                {i ? <ChevronRight /> : <HardDrive />}
                <span>
                  {i ? n.entry.name : drive.name + " (" + drive.letter + ":)"}
                </span>
              </button>
            ))}
          </nav>
          <span className="demo">
            <ShieldCheck />
            Demo Mode
          </span>
          <button
            className="theme"
            onClick={toggle}
            aria-label={"Use " + (dark ? "light" : "dark") + " theme"}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </header>
        <main>
          <div className="heading">
            <h1 ref={title} tabIndex={-1}>
              {page}
            </h1>
            {explorer && (
              <div className="modes" role="group" aria-label="View">
                {modes.map((m, i) => {
                  const Icon = views[i];
                  return (
                    <button
                      key={m}
                      aria-pressed={mode === m}
                      onClick={() => setMode(m)}
                    >
                      <Icon />
                      {m}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
          {(explorer || page === "Largest Files") && <Explorer ws={ws} />}
          {["Insights", "Duplicate Finder", "File Age", "Snapshots"].includes(
            page,
          ) && (
            <Intelligence key={drive.letter + snapshot.capturedAt} ws={ws} />
          )}
          {page === "Overview" && (
            <>
              <Distribution ws={ws} overview />
              <div className="heading">
                <h2>Largest Files</h2>
                <button className="link" onClick={() => ws.go("Largest Files")}>
                  View all <ArrowRight />
                </button>
              </div>
              <EntryList
                rows={ws.data.files.slice(0, 5)}
                activate={ws.reveal}
              />
            </>
          )}
          {page === "Settings" && (
            <section className="copy">
              <h2>Appearance</h2>
              <p>Choose a theme for this session.</p>
              <button className="action" onClick={toggle}>
                {dark ? <Sun /> : <Moon />}Use {dark ? "light" : "dark"} mode
              </button>
            </section>
          )}
          {page === "About" && (
            <section className="copy">
              <h2>StorageMAP</h2>
              <p>
                Explore simulated Windows drives. All names, sizes and dates are
                fictional. Sizes show allocated space in decimal units. Real
                scans and file operations are unavailable.
              </p>
              <h2>Keyboard shortcuts</h2>
              <p>
                Press / to search within the current folder. Escape clears the
                search field or dismisses a tooltip. Use Tab and Enter to
                navigate. In a list, use ↑, ↓, Home, End, Page Up and Page Down.
              </p>
            </section>
          )}
        </main>
        <footer>
          <CheckCircle2 />
          Synthetic data only
          <span>
            {ws.data.files.length.toLocaleString("en-US")} files ·{" "}
            {format(ws.data.free)} free
          </span>
        </footer>
      </div>
    </div>
  );
}
