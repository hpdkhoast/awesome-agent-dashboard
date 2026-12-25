// The bridge looks on the page: one read of the registry shared by every tag, redrawn when the owner changes a look.
import { useEffect, useState } from "react";
import { registry } from "./bridge";
import { lookFor, looksOf, type Looks } from "./look";

const EVENT = "aad:looks";
let known: Looks = {};
export const looksChanged = (boxes: Parameters<typeof looksOf>[0]) => { known = looksOf(boxes); window.dispatchEvent(new Event(EVENT)); };

export function useLooks(): Looks {
  const [looks, setLooks] = useState<Looks>(known);
  useEffect(() => {
    let gone = false;
    const on = () => !gone && setLooks(known);
    window.addEventListener(EVENT, on);
    void Promise.resolve(registry()).then((b) => { known = looksOf(b ?? []); on(); }, () => {});
    return () => { gone = true; window.removeEventListener(EVENT, on); };
  }, []);
  return looks;
}

/** The machine a run, a session, a plan or an item is on: its colour and its shown name. */
export function BoxTag({ name, looks }: { name?: string; looks?: Looks }) {
  const read = useLooks(), l = lookFor(looks ?? read, name);
  return (
    <span className="box-tag" data-box={l.name} data-box-colour={l.colour} title={l.label === l.name ? `Machine ${l.name}` : `Machine ${l.label} (${l.name})`}>
      <i style={{ background: l.colour }} />{l.label}
    </span>
  );
}

/** The same in a list row, where it only helps when there is more than one machine to tell apart. */
export function OnBox({ name }: { name?: string }) {
  const looks = useLooks();
  return name && Object.keys(looks).length > 1 ? <> · <BoxTag name={name} looks={looks} /></> : null;
}
