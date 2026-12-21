import { useEffect, useRef } from "react";
import { GameManager } from "../game/GameManager";

export function App() {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const gm = new GameManager();
    if (host.current) gm.mount(host.current);
    return () => gm.destroy();
  }, []);

  return (
    <div className="shell">
      <header className="top">
        <h1>Daemon Daycare</h1>
      </header>
      <main ref={host} className="stage" />
    </div>
  );
}
