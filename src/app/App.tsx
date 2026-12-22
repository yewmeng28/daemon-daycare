import { useEffect, useMemo, useRef, useState } from "react";
import { GameManager } from "../game/GameManager";
import type { Command, StateSnapshot } from "../game/events";
import { createStarterRoster } from "../domain/creatures/daemon";
import { ProfilePanel } from "./ProfilePanel";

export function App() {
  const host = useRef<HTMLDivElement>(null);
  const gm = useMemo(() => new GameManager(), []);
  // static daemon identity (name, species, ...); live needs arrive in snapshots from the game
  const roster = useMemo(() => new Map(createStarterRoster().map((d) => [d.id, d])), []);
  const [selected, setSelected] = useState<string | null>(null);
  const [snap, setSnap] = useState<StateSnapshot | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (host.current) gm.mount(host.current);
    let timer: number | undefined;
    const offs = [
      gm.bus.on("select", setSelected),
      gm.bus.on("state", setSnap),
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

  const send = (c: Command) => gm.bus.emit("command", c);
  const daemon = selected ? roster.get(selected) : undefined;
  const view = snap?.daemons.find((v) => v.id === selected);
  return (
    <div className="shell">
      <header className="top">
        <h1>Daemon Daycare</h1>
      </header>
      <div className="stagewrap">
        <main ref={host} className="stage" />
        {toast && <div className="toast">{toast}</div>}
        {daemon && view && snap && (
          <ProfilePanel
            daemon={daemon}
            view={view}
            inventory={snap.inventory}
            onCommand={send}
            onClose={() => gm.bus.emit("select", null)}
          />
        )}
      </div>
    </div>
  );
}
