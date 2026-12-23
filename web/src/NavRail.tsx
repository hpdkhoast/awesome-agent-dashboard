// Where everything is, always on screen: on a wide page a rail at the left (search, the view's tabs in groups, the last
// chats), on a narrow one a bar at the bottom. The groups come from views.ts navGroups; Ctrl + Space lists the same tabs.
import type { ReactNode } from "react";
import "./nav.css";
import { keyName } from "./keyMap";
import { MENU_EVENT, type TabEntry } from "./TabMenu";
import type { TabId } from "./prefs";
import type { NavGroup } from "./views";

const ICON: Record<TabId, string> = {
  home: "M3 11l9-7 9 7M5 10v10h14V10",
  inbox: "M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6H3v-6z",
  sessions: "M4 5h16v11H10l-5 4v-4H4z",
  plans: "M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1",
  runs: "M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z",
  report: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6",
  projects: "M3 6h6l2 2h10v11H3z",
  records: "M6 3h12v18l-6-4-6 4z",
  office: "M4 21V7l8-4 8 4v14M9 21v-5h6v5M9 10h1M14 10h1",
  money: "M3 7h18v11H3zM12 10v5M10 12.5h4",
  rates: "M4 17l5-6 4 3 7-8M15 6h5v5",
  storage: "M4 6c0-3 16-3 16 0v12c0 3-16 3-16 0zM4 6c0 3 16 3 16 0M4 12c0 3 16 3 16 0",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4",
};
const Icon = ({ d }: { d: string }) => <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
const openSearch = () => window.dispatchEvent(new Event(MENU_EVENT));

function NavItem({ t, on, onPick }: { t: TabEntry; on: boolean; onPick: (t: TabId) => void }) {
  return (
    <button className={on ? "nav-item on" : "nav-item"} aria-current={on ? "page" : undefined} title={t.title} onClick={() => onPick(t.id)}>
      <Icon d={ICON[t.id]} /><span>{t.label}</span>{t.badge}
    </button>
  );
}

const BARE = ["Work", "Settings"]; // groups that need no heading
type NavProps = { groups: NavGroup[]; tabs: TabEntry[]; tab: TabId; onPick: (t: TabId) => void };
// a tab this page does not offer (Money in local mode) has no entry, so it is left out here too
const entries = (g: NavGroup, tabs: TabEntry[]) => g.tabs.flatMap((id) => tabs.find((t) => t.id === id) ?? []);

export function NavRail({ groups, tabs, tab, onPick, children }: NavProps & { children?: ReactNode }) {
  return (
    <aside className="side nav-rail" tabIndex={-1} aria-label="Sidebar">
      <button className="nav-search" aria-haspopup="dialog" onClick={openSearch}><span>Search</span><kbd>{keyName("search")}</kbd></button>
      <nav aria-label="Pages">
        {groups.map((g) => {
          const list = entries(g, tabs);
          return list.length > 0 && (
            <div key={g.name} className="nav-group" role="group" aria-label={g.name}>
              {!BARE.includes(g.name) && <p className="nav-head">{g.name}</p>}
              {list.map((t) => <NavItem key={t.id} t={t} on={t.id === tab} onPick={onPick} />)}
            </div>
          );
        })}
      </nav>
      {children}
    </aside>
  );
}

/** The narrow page's bar: the first group, and More for the rest (the same box as Ctrl + Space). */
export function NavBar({ groups, tabs, tab, onPick }: NavProps) {
  const main = entries(groups[0], tabs);
  return (
    <nav className="nav-bar" aria-label="Pages">
      {main.map((t) => <NavItem key={t.id} t={t} on={t.id === tab} onPick={onPick} />)}
      <button className={main.some((t) => t.id === tab) ? "nav-item" : "nav-item on"} aria-haspopup="dialog" onClick={openSearch}>
        <Icon d="M5 12h.01M12 12h.01M19 12h.01" /><span>More</span>
      </button>
    </nav>
  );
}
