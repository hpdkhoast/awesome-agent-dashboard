// Where everything is, always on screen: on a wide page a rail at the left (search, the view's tabs in groups, the last
// chats), on a narrow one a bar at the bottom. The groups come from views.ts navGroups; Ctrl + Space lists the same tabs.
import type { ReactNode } from "react";
import "./nav.css";
import { keyName } from "./keyMap";
import { MENU_EVENT, type TabEntry } from "./TabMenu";
import type { TabId } from "./prefs";
import { Icon, TabIcon } from "./TabIcon";
import type { NavGroup } from "./views";

const openSearch = () => window.dispatchEvent(new Event(MENU_EVENT));

function NavItem({ t, on, onPick }: { t: TabEntry; on: boolean; onPick: (t: TabId) => void }) {
  return (
    <button className={on ? "nav-item on" : "nav-item"} aria-current={on ? "page" : undefined} title={t.title} onClick={() => onPick(t.id)}>
      <TabIcon tab={t.id} /><span>{t.label}</span>{t.badge}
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
