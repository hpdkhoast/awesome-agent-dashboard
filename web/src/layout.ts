// The sidebar of a wide page (NavRail.tsx): how wide it is, when it fits, and whether this browser hid it. Sizes are in
// rem, so it grows with the text size (P1, the owner, 2026-12-12: "Side panels grow with text").

// At STACK_AT px and below the page stacks (styles.css @media (max-width: 900px)): one column and the bar at the bottom.
export const STACK_AT = 900;
export const RAIL = 10;
export const MAIN_MIN = 22; // about 40 characters of the page's text: with less beside it, the sidebar folds
const KEY = "aad.layout";

export function loadRailHidden(): boolean {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}")?.leftHidden === true;
  } catch {
    return false;
  }
}
export function saveRailHidden(leftHidden: boolean): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ leftHidden }));
  } catch {
    // private window or blocked storage: it still works for this page view
  }
}

export const railFits = (windowWidth: number, root = 16) => windowWidth > STACK_AT && windowWidth >= (RAIL + MAIN_MIN) * root;
export const gridColumns = (rail: boolean) => `${rail ? RAIL : 0}rem minmax(0, 1fr)`;
