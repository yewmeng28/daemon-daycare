import { NEED_LABELS, type Daemon } from "../domain/creatures/daemon";
import { SPECIES } from "../domain/creatures/species";

interface Props {
  daemon: Daemon;
  activity: string;
  onClose: () => void;
}

export function ProfilePanel({ daemon, activity, onClose }: Props) {
  const sp = SPECIES[daemon.speciesId];
  const owner = daemon.ownership.kind === "guest" ? `Guest of ${daemon.ownership.owner}` : "Resident";
  return (
    <aside className="profile" aria-label={`${daemon.name} profile`}>
      <button className="close" onClick={onClose} aria-label="Close profile">
        ×
      </button>
      <h2>{daemon.name}</h2>
      <p className="sub">
        {sp.name} · {sp.element} · {owner}
      </p>
      <p className="blurb">{sp.blurb}</p>
      <dl>
        <dt>Activity</dt>
        <dd>{activity}</dd>
        <dt>Age</dt>
        <dd>{daemon.ageDays} days</dd>
        <dt>Personality</dt>
        <dd>{daemon.personality.join(", ")}</dd>
      </dl>
      <h3>Needs</h3>
      {(Object.keys(NEED_LABELS) as (keyof typeof NEED_LABELS)[]).map((k) => (
        <div className="need" key={k}>
          <span>{NEED_LABELS[k]}</span>
          <div className="bar" role="progressbar" aria-valuenow={daemon.needs[k]} aria-valuemin={0} aria-valuemax={100}>
            <i className={k} style={{ width: `${daemon.needs[k]}%` }} />
          </div>
        </div>
      ))}
      <div className="need">
        <span>Affection</span>
        <div className="bar">
          <i className="affection" style={{ width: `${daemon.affection}%` }} />
        </div>
      </div>
    </aside>
  );
}
