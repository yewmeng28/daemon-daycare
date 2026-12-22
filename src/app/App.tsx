import { useEffect, useMemo, useRef, useState } from "react";
import { GameManager } from "../game/GameManager";
import type { Command, StateSnapshot } from "../game/events";
import { IndexedDbStore } from "../persistence/indexedDb/store";
import { loadGame, type BootResult } from "../persistence/boot";
import { SaveError } from "../persistence/errors";
import { reputationLevel } from "../domain/bookings/bookings";
import { ProfilePanel } from "./ProfilePanel";
import { BookingsPanel, JournalPanel, NurseryPanel, ShopPanel } from "./Panels";

const store = new IndexedDbStore();

/** Loads the save (with offline progression) before starting the game. */
export function App() {
  const [boot, setBoot] = useState<BootResult | null>(null);
  useEffect(() => {
    let live = true;
    void loadGame(store).then((b) => live && setBoot(b));
    return () => {
      live = false;
    };
  }, []);
  if (!boot) return <div className="shell loading">Loading…</div>;
  return <Game boot={boot} />;
}

function download(name: string, text: string): void {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
}

function Game({ boot }: { boot: BootResult }) {
  const host = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const gm = useMemo(() => new GameManager(boot.care, store), [boot]);
  const [panel, setPanel] = useState<"bookings" | "shop" | "nursery" | "journal" | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [snap, setSnap] = useState<StateSnapshot | null>(null);
  const [toast, setToast] = useState<string | null>(boot.notice ?? null);

  useEffect(() => {
    if (host.current) gm.mount(host.current);
    let timer: number | undefined = boot.notice ? window.setTimeout(() => setToast(null), 6000) : undefined;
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
  }, [gm, boot.notice]);

  const onImport = async (file: File | undefined) => {
    if (!file) return;
    try {
      await gm.importSave(await file.text());
      window.location.reload();
    } catch (e) {
      setToast(e instanceof SaveError ? `Import failed: ${e.message}` : "Import failed.");
    }
  };
  const onReset = async () => {
    if (!window.confirm("Delete your save and start a new daycare?")) return;
    await gm.reset();
    window.location.reload();
  };
  const send = (c: Command) => gm.bus.emit("command", c);
  const daemon = selected ? snap?.roster.find((r) => r.id === selected) : undefined;
  const view = snap?.daemons.find((v) => v.id === selected);
  return (
    <div className="shell">
      <header className="top">
        <h1>Daemon Daycare</h1>
        <div className="stats" aria-label="Daycare status">
          <span title="Coins">
            🪙 <b data-testid="coins">{snap ? snap.coins : "…"}</b>
          </span>
          <span title="Reputation level">⭐ Lv {snap ? reputationLevel(snap.reputation) : 1}</span>
        </div>
        <nav className="menu" aria-label="Daycare">
          <button onClick={() => setPanel(panel === "bookings" ? null : "bookings")}>
            Bookings{snap && snap.offers.length > 0 ? ` (${snap.offers.length})` : ""}
          </button>
          <button onClick={() => setPanel(panel === "nursery" ? null : "nursery")}>
            Nursery{snap && snap.eggs.length > 0 ? ` (${snap.eggs.length})` : ""}
          </button>
          <button onClick={() => setPanel(panel === "journal" ? null : "journal")}>Journal</button>
          <button onClick={() => setPanel(panel === "shop" ? null : "shop")}>Shop</button>
        </nav>
        <nav className="menu" aria-label="Save">
          <button onClick={() => download("daemon-daycare-save.json", gm.exportSave())}>Export</button>
          <button onClick={() => fileInput.current?.click()}>Import</button>
          <button onClick={() => void onReset()}>New game</button>
          <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={(e) => void onImport(e.target.files?.[0])} />
        </nav>
      </header>
      <div className="stagewrap">
        <main ref={host} className="stage" />
        {toast && <div className="toast">{toast}</div>}
        {snap && panel === "bookings" && <BookingsPanel snap={snap} onCommand={send} onClose={() => setPanel(null)} />}
        {snap && panel === "nursery" && <NurseryPanel snap={snap} onCommand={send} onClose={() => setPanel(null)} />}
        {snap && panel === "journal" && <JournalPanel snap={snap} onClose={() => setPanel(null)} />}
        {snap && panel === "shop" && <ShopPanel snap={snap} onCommand={send} onClose={() => setPanel(null)} />}
        {daemon && view && snap && !panel && (
          <ProfilePanel
            daemon={daemon}
            booking={snap.bookings.find((b) => b.daemonId === daemon.id)}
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
