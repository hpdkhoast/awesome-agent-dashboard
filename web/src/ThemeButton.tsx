import { useEffect, useState } from "react";
import { useSettings } from "./prefs";

const night = () => matchMedia("(prefers-color-scheme: dark)");

/** Light or dark in one press, from what is on screen now. Settings > Theme also has System: it follows the device. */
export function ThemeButton() {
  const [s, set] = useSettings();
  const [system, setSystem] = useState(() => night().matches);
  useEffect(() => {
    const m = night(), f = () => setSystem(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  const dark = s.theme === "system" ? system : s.theme === "dark";
  const label = dark ? "Light theme" : "Dark theme";
  return (
    <button className="chip theme-btn" data-theme-btn aria-label={label} title={`${label} (Settings > Theme can follow the device)`} onClick={() => set({ theme: dark ? "light" : "dark" })}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={dark
        ? "M12 8a4 4 0 100 8 4 4 0 000-8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
        : "M20 14.5A8.5 8.5 0 019.5 4 8.5 8.5 0 1020 14.5z"} /></svg>
    </button>
  );
}
