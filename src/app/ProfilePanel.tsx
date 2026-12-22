import { NEED_LABELS } from "../domain/creatures/daemon";
import { SPECIES } from "../domain/creatures/species";
import { FOODS, FOOD_IDS, type Inventory } from "../domain/care/food";
import { foodReaction } from "../domain/care/actions";
import { formatDuration } from "../domain/simulation/simulate";
import type { BookingView, Command, DaemonView, StateSnapshot } from "../game/events";

type Info = StateSnapshot["roster"][number];

interface Props {
  daemon: Info;
  booking?: BookingView;
  view: DaemonView;
  inventory: Inventory;
  onCommand: (c: Command) => void;
  onClose: () => void;
}

export function ProfilePanel({ daemon, booking, view, inventory, onCommand, onClose }: Props) {
  const sp = SPECIES[daemon.speciesId];
  const owner = daemon.ownership === "guest" ? `Guest of ${daemon.owner}` : "Resident";
  const asleep = view.activity === "Sleeping";
  const id = daemon.id;
  return (
    <aside className="profile" aria-label={`${daemon.name} profile`}>
      <button className="close" onClick={onClose} aria-label="Close profile">
        ×
      </button>
      <h2>{daemon.name}</h2>
      <p className="sub">
        {sp.name} · {sp.element} · {owner}
      </p>
      <dl>
        <dt>Form</dt>
        <dd>
          {daemon.formName} (stage {daemon.stage}/3)
        </dd>
        <dt>Activity</dt>
        <dd>{view.activity}</dd>
        {booking && (
          <>
            <dt>Going home</dt>
            <dd>in {formatDuration(Math.max(0, booking.endAt - Date.now()))}</dd>
          </>
        )}
        <dt>Age</dt>
        <dd>
          {Math.floor(daemon.ageDays)} days{daemon.adult ? "" : " (baby)"}
        </dd>
        {daemon.parentNames && (
          <>
            <dt>Parents</dt>
            <dd>{daemon.parentNames.join(" & ")}</dd>
          </>
        )}
        {daemon.ownership === "resident" && (
          <>
            <dt>Bond</dt>
            <dd>
              Lv {daemon.bondLevel}
              {daemon.petsToNext !== null ? ` · ${daemon.petsToNext} more pets to evolve` : " · fully evolved"}
            </dd>
          </>
        )}
        {daemon.friends.length > 0 && (
          <>
            <dt>Friends</dt>
            <dd>{daemon.friends.map((f) => `${f.name}${f.level === 2 ? " ♥" : ""}`).join(", ")}</dd>
          </>
        )}
        <dt>Personality</dt>
        <dd>{daemon.personality.join(", ")}</dd>
      </dl>
      <h3>Needs</h3>
      {(Object.keys(NEED_LABELS) as (keyof typeof NEED_LABELS)[]).map((k) => (
        <div className="need" key={k}>
          <span>{NEED_LABELS[k]}</span>
          <div className="bar" role="progressbar" aria-label={NEED_LABELS[k]} aria-valuenow={Math.round(view.needs[k])} aria-valuemin={0} aria-valuemax={100}>
            <i className={k} style={{ width: `${view.needs[k]}%` }} />
          </div>
        </div>
      ))}
      <div className="need">
        <span>Affection</span>
        <div className="bar" role="progressbar" aria-label="Affection" aria-valuenow={Math.round(view.affection)} aria-valuemin={0} aria-valuemax={100}>
          <i className="affection" style={{ width: `${view.affection}%` }} />
        </div>
      </div>
      <div className="actions">
        <button onClick={() => onCommand({ type: "pet", id })}>Pet</button>
        <button onClick={() => onCommand({ type: "play", id })}>Play</button>
        <button onClick={() => onCommand({ type: "groom", id })}>Groom</button>
        {asleep ? (
          <button onClick={() => onCommand({ type: "wake", id })}>Wake</button>
        ) : (
          <button onClick={() => onCommand({ type: "sleep", id })}>Sleep</button>
        )}
      </div>
      <h3>Feed</h3>
      <div className="foods">
        {FOOD_IDS.map((f) => {
          const r = foodReaction(daemon, f);
          return (
            <button
              key={f}
              className={`food ${r}`}
              disabled={inventory[f] <= 0}
              title={`${FOODS[f].name}${r === "favourite" ? " (favourite!)" : r === "disliked" ? " (dislikes)" : ""}`}
              aria-label={`Feed ${FOODS[f].name}`}
              onClick={() => onCommand({ type: "feed", id, food: f })}
            >
              {FOODS[f].emoji}
              <small>×{inventory[f]}</small>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
