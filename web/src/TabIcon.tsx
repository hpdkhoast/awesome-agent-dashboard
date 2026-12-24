// One line picture per tab: the sidebar, the bottom bar and an empty page of that tab show the same one.
import type { TabId } from "./prefs";

const ICON: Record<TabId, string> = {
  home: "M3 11l9-7 9 7M5 10v10h14V10",
  inbox: "M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6H3v-6z",
  sessions: "M4 5h16v11H10l-5 4v-4H4z",
  plans: "M9 6h11M9 12h11M9 18h11M4 6h1M4 12h1M4 18h1",
  runs: "M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v6h-4z",
  health: "M3 12h4l3-7 4 14 3-7h4",
  report: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6",
  projects: "M3 6h6l2 2h10v11H3z",
  records: "M6 3h12v18l-6-4-6 4z",
  office: "M4 21V7l8-4 8 4v14M9 21v-5h6v5M9 10h1M14 10h1",
  money: "M3 7h18v11H3zM12 10v5M10 12.5h4",
  rates: "M4 17l5-6 4 3 7-8M15 6h5v5",
  storage: "M4 6c0-3 16-3 16 0v12c0 3-16 3-16 0zM4 6c0 3 16 3 16 0M4 12c0 3 16 3 16 0",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4",
};
export const Icon = ({ d }: { d: string }) => <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>;
export const TabIcon = ({ tab }: { tab: TabId }) => <Icon d={ICON[tab]} />;
