import { FOODS, FOOD_IDS } from "../domain/care/food";
import { PRICES } from "../domain/economy/shop";
import { BREEDING } from "../domain/breeding/breeding";
import { REPUTATION_STEPS, maxGuests, reputationLevel, rewardMultiplier } from "../domain/bookings/bookings";
import { ALL_FORMS, SPECIES } from "../domain/creatures/species";
import { assetUrl } from "../utils/assetUrl";
import { formatDuration } from "../domain/simulation/simulate";
import type { Command, StateSnapshot } from "../game/events";

interface Props {
  snap: StateSnapshot;
  onCommand: (c: Command) => void;
  onClose: () => void;
}

export function BookingsPanel({ snap, onCommand, onClose }: Props) {
  const lvl = reputationLevel(snap.reputation);
  const next = REPUTATION_STEPS[lvl];
  const guests = snap.bookings.length;
  return (
    <section className="modal" role="dialog" aria-label="Bookings">
      <button className="close" onClick={onClose} aria-label="Close bookings">
        ×
      </button>
      <h2>Bookings</h2>
      <p className="sub">
        Reputation level {lvl} ({snap.reputation} pts{next !== undefined ? `, next at ${next}` : ", max"}) · guests {guests}/{maxGuests(snap.reputation)} · pay ×
        {rewardMultiplier(snap.reputation).toFixed(1)}
      </p>
      <h3>Trainers waiting</h3>
      {snap.offers.length === 0 && <p className="empty">No trainers right now. New ones arrive over time.</p>}
      {snap.offers.map((o) => (
        <div className="card" key={o.id}>
          <div>
            <strong>{o.guestName}</strong> the {SPECIES[o.speciesId].name}
            <small>
              {o.trainer}: {o.trainerNote}
            </small>
            <small>
              Stays {formatDuration(o.durationMs)} · pays ~{Math.round(o.baseReward * rewardMultiplier(snap.reputation))} coins · loves {FOODS[SPECIES[o.speciesId].favouriteFoods[0]].name}
            </small>
          </div>
          <div className="btns">
            <button onClick={() => onCommand({ type: "acceptOffer", offerId: o.id })}>Accept</button>
            <button onClick={() => onCommand({ type: "declineOffer", offerId: o.id })}>Decline</button>
          </div>
        </div>
      ))}
      <h3>Guests in your care</h3>
      {snap.bookings.length === 0 && <p className="empty">No guests.</p>}
      {snap.bookings.map((b) => (
        <div className="card" key={b.id}>
          <div>
            <strong>{b.name}</strong> the {SPECIES[b.speciesId].name}
            <small>
              {b.trainer} returns in {formatDuration(Math.max(0, b.endAt - Date.now()))}
            </small>
          </div>
        </div>
      ))}
      <p className="hint">Keep guests fed, clean and happy. Better care means more stars, more coins and more reputation.</p>
    </section>
  );
}

export function ShopPanel({ snap, onCommand, onClose }: Props) {
  return (
    <section className="modal" role="dialog" aria-label="Shop">
      <button className="close" onClick={onClose} aria-label="Close shop">
        ×
      </button>
      <h2>Shop</h2>
      <p className="sub">You have {snap.coins} coins.</p>
      {FOOD_IDS.map((f) => (
        <div className="card" key={f}>
          <div>
            {FOODS[f].emoji} <strong>{FOODS[f].name}</strong>
            <small>
              In stock: {snap.inventory[f]} · +{FOODS[f].nutrition} hunger
            </small>
          </div>
          <div className="btns">
            <button disabled={snap.coins < PRICES[f]} onClick={() => onCommand({ type: "buyFood", food: f })} aria-label={`Buy ${FOODS[f].name}`}>
              Buy · {PRICES[f]}c
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}

export function NurseryPanel({ snap, onCommand, onClose }: Props) {
  const now = Date.now();
  return (
    <section className="modal" role="dialog" aria-label="Nursery">
      <button className="close" onClick={onClose} aria-label="Close nursery">
        ×
      </button>
      <h2>Nursery</h2>
      <p className="sub">
        Eggs {snap.eggs.length}/{BREEDING.maxEggs} · supervised breeding costs {BREEDING.fee} coins when it works
      </p>
      <h3>Eggs</h3>
      {snap.eggs.length === 0 && <p className="empty">No eggs yet.</p>}
      {snap.eggs.map((e) => {
        const pct = Math.min(100, Math.round(((now - e.createdAt) / (e.hatchAt - e.createdAt)) * 100));
        return (
          <div className="card" key={e.id}>
            <div style={{ flex: 1 }}>
              🥚 <strong>{e.gift ? `Gift from ${e.gift}` : `${e.parents[0]} & ${e.parents[1]}`}</strong>
              <small>Hatches in {formatDuration(Math.max(0, e.hatchAt - now))}</small>
              <div className="bar" role="progressbar" aria-label="Incubation" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                <i className="affection" style={{ width: `${pct}%` }} />
              </div>
            </div>
            <div className="btns">
              <button disabled={now < e.nextWarmAt} onClick={() => onCommand({ type: "warmEgg", eggId: e.id })}>
                Keep warm
              </button>
            </div>
          </div>
        );
      })}
      <h3>Pairs</h3>
      {snap.pairs.length === 0 && <p className="empty">You need at least two resident Daemons.</p>}
      {snap.pairs.map((p) => (
        <div className="card" key={`${p.a}|${p.b}`}>
          <div style={{ flex: 1 }}>
            <strong>
              {p.aName} + {p.bName}
            </strong>
            <small>{p.ok ? `${p.chance}% chance of success` : p.reason}</small>
            <div className="bar" role="progressbar" aria-label={`Bond ${p.aName} and ${p.bName}`} aria-valuenow={p.bondPct} aria-valuemin={0} aria-valuemax={100}>
              <i className="happiness" style={{ width: `${p.bondPct}%` }} />
            </div>
          </div>
          <div className="btns">
            <button disabled={!p.ok} onClick={() => onCommand({ type: "breed", a: p.a, b: p.b })} aria-label={`Breed ${p.aName} and ${p.bName}`}>
              Breed
            </button>
          </div>
        </div>
      ))}
      <p className="hint">Daemons that spend time close together build a bond (the bar). Bonded, happy pairs may start a family on their own.</p>
    </section>
  );
}

const KIND_ICON: Record<string, string> = { discovery: "🔎", hatch: "🥚", evolution: "✨", booking: "🧳", friendship: "💞", event: "🎉", milestone: "🏆" };

export function JournalPanel({ snap, onClose }: Omit<Props, "onCommand">) {
  const found = new Set(snap.journal.discovered);
  const s = snap.journal.stats;
  return (
    <section className="modal" role="dialog" aria-label="Journal">
      <button className="close" onClick={onClose} aria-label="Close journal">
        ×
      </button>
      <h2>Daemon Journal</h2>
      <p className="sub">
        Discovered {found.size}/{ALL_FORMS.length} forms · {s.eggsHatched} eggs hatched · {s.evolutions} evolutions · {s.petsGiven} pets
      </p>
      <div className="dex">
        {ALL_FORMS.map(({ form, speciesId, stage }) => {
          const seen = found.has(form.art);
          return (
            <div className={`dexcell ${seen ? "seen" : "unseen"}`} key={form.art} title={seen ? form.name : "Not discovered yet"}>
              <div
                className="portrait"
                style={{
                  width: form.size[0],
                  height: form.size[1],
                  backgroundImage: `url(${assetUrl(`assets/anim/${form.art}_idle.png`)})`,
                  backgroundPosition: "0 0",
                }}
              />
              <small>{seen ? form.name : "???"}</small>
              <small className="el">
                {SPECIES[speciesId].element} · stage {stage}
              </small>
            </div>
          );
        })}
      </div>
      <h3>Notes</h3>
      {snap.journal.entries.length === 0 && <p className="empty">Nothing yet. Go and make some memories.</p>}
      <ul className="notes">
        {[...snap.journal.entries].reverse().map((e, i) => (
          <li key={`${e.at}-${i}`}>
            {KIND_ICON[e.kind] ?? "•"} {e.text}
          </li>
        ))}
      </ul>
    </section>
  );
}
