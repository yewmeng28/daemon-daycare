import { FOODS, FOOD_IDS } from "../domain/care/food";
import { PRICES } from "../domain/economy/shop";
import { REPUTATION_STEPS, maxGuests, reputationLevel, rewardMultiplier } from "../domain/bookings/bookings";
import { SPECIES } from "../domain/creatures/species";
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
