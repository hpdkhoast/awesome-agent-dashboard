// What every page has in the same place: where you are (Crumbs, in the top bar), its name and one line about it
// (PageHead, first in the body), and, with nothing to show, what belongs here and what to do next (Empty, in the middle).
import type { ReactNode } from "react";
import "./pageHead.css";
import type { TabId } from "./prefs";
import { TabIcon } from "./TabIcon";

/** group › page › the item shown. children: the page's own part, a button when the page has a list to pick from. */
export function Crumbs({ group, item, children }: { group?: string; item?: string; children: ReactNode }) {
  return (
    <nav className="crumbs" aria-label="Breadcrumb" data-crumbs>
      <ol>
        {group && <li className="crumb-group">{group}</li>}
        <li className="top-where" aria-current={item ? undefined : "page"}>{children}</li>
        {item && <li className="crumb-item" aria-current="page" title={item}>{item}</li>}
      </ol>
    </nav>
  );
}

export function PageHead({ title, note, children }: { title: ReactNode; note?: ReactNode; children?: ReactNode }) {
  return (
    <div className="page-head">
      <div><h1>{title}</h1>{note && <p className="muted small">{note}</p>}</div>
      {children}
    </div>
  );
}

/** inset: beside other content, not alone on the page. children: the button that ends the emptiness. */
export function Empty({ tab, title, note, inset, busy, children }: { tab: TabId; title: string; note?: ReactNode; inset?: boolean; busy?: boolean; children?: ReactNode }) {
  return (
    <div className={inset ? "empty inset" : "empty"} data-empty-page aria-busy={busy || undefined}>
      <TabIcon tab={tab} />
      <b>{title}</b>
      {note && <p className="muted small">{note}</p>}
      {children}
    </div>
  );
}
