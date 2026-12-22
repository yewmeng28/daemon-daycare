import { useEffect, useMemo, useRef, useState } from "react";
import { GameManager } from "../game/GameManager";
import { createStarterRoster } from "../domain/creatures/daemon";
import { ProfilePanel } from "./ProfilePanel";

export function App() {
  const host = useRef<HTMLDivElement>(null);
  const gm = useMemo(() => new GameManager(), []);
  const roster = useMemo(() => new Map(createStarterRoster().map((d) => [d.id, d])), []);
  const [selected, setSelected] = useState<{ id: string; activity: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (host.current) gm.mount(host.current);
    let timer: number | undefined;
    const offs = [
      gm.bus.on("select", setSelected),
      gm.bus.on("activity", (a) => setSelected((s) => (s && s.id === a.id ? a : s))),
      gm.bus.on("toast", (m) => {
        setToast(m);
        window.clearTimeout(timer);
        timer = window.setTimeout(() => setToast(null), 2600);
      }),
    ];
    return () => {
      offs.forEach((off) => off());
      window.clearTimeout(timer);
      gm.destroy();
    };
  }, [gm]);

  const daemon = selected ? roster.get(selected.id) : undefined;
  return (
    <div className="shell">
      <header className="top">
        <h1>Daemon Daycare</h1>
      </header>
      <div className="stagewrap">
        <main ref={host} className="stage" />
        {toast && <div className="toast">{toast}</div>}
        {daemon && selected && (
          <ProfilePanel daemon={daemon} activity={selected.activity} onClose={() => setSelected(null)} />
        )}
      </div>
    </div>
  );
}
