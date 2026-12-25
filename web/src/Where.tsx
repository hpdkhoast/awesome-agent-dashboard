// Where you are, in the top bar: project / plan / step. It stays while the page scrolls.
import { useSyncExternalStore } from "react";
import { keyName } from "./keyMap";

// the place in the top bar the page's own list draws its pick in (Panes.tsx): only the page knows its steps
let slot: HTMLElement | null = null;
const subs = new Set<() => void>();
const setSlot = (el: HTMLElement | null) => { slot = el; subs.forEach((f) => f()); };
export const useWhereSlot = () => useSyncExternalStore((f) => { subs.add(f); return () => void subs.delete(f); }, () => slot, () => null);

// onPick: opens the list to pick another; without it (a phone: the list is on the page) the title is text
export function Where({ project, onProject, title, onPick }: { project: string; onProject: () => void; title: string; onPick?: () => void }) {
  return (
    <nav className="where" aria-label="Where you are">
      <ol>
        {project && <li><button onClick={onProject} title={`Open the project ${project}`}>{project}</button></li>}
        <li className="where-title" aria-current="page">
          {onPick ? <button onClick={onPick} aria-haspopup="dialog" title={`${title}: pick another (${keyName("items")})`}><span>{title}</span> <i aria-hidden="true">▾</i></button> : <span>{title}</span>}
        </li>
        <li className="where-step" ref={setSlot} />
      </ol>
    </nav>
  );
}
