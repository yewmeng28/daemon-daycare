# Daemon Daycare
## Game Design Document (GDD)

**Version:** 2.1  
**Status:** Initial development specification  
**Genre:** Creature-raising / cosy life simulation / daycare management  
**Platform:** Web (desktop and mobile), installable PWA  
**Technology:** React, TypeScript, Phaser 3, IndexedDB, optional Supabase  
**Hosting:** GitHub Pages  
**Monetisation:** None  
**Art Direction:** Modern pixel art, top-down perspective  
**IP Direction:** Entirely original intellectual property

---

# 1. Game Overview

## 1.1 Concept

**Daemon Daycare** is a cosy creature-raising and daycare management game where players operate their own sanctuary for adorable, unusual creatures known as **Daemons**.

Players take care of Daemons by feeding them, playing with them, petting them, keeping them clean and ensuring they get enough rest.

The daycare accommodates two types of Daemons:

- **Guest Daemons:** Temporarily entrusted to the daycare by their trainers. They must be cared for until their booking ends.
- **Resident Daemons:** Permanently owned by the player. They live at the daycare and can form relationships, reproduce and potentially produce offspring.

Players can also breed compatible resident Daemons, hatch eggs, raise offspring and gradually expand their collection.

The game should feel alive even when the player is not actively interacting with it. Daemons should wander around, interact with their environment, sleep, play and react to one another autonomously.

## 1.2 Game Identity and Terminology

The game's title is **Daemon Daycare**.

Within the game's universe, the creatures are called **Daemons**.

Use the following terminology consistently:

| Term | Meaning |
|---|---|
| Daemon | General term for a creature in the game |
| Species | A distinct kind of Daemon |
| Resident Daemon | A Daemon permanently owned by the player |
| Guest Daemon | A Daemon temporarily entrusted to the daycare |
| Trainer | An NPC who owns and entrusts Guest Daemons |
| Daemon Egg | An egg produced through breeding |
| Nursery | Facility for incubation and hatching |
| Daemon Journal | Collection and discovery record |
| Daycare | The player's facility and home for Daemons |

The word "Daemon" refers to the game's original fantasy creatures. It should not imply that all Daemons are evil, demonic or hostile.

The overall tone should remain charming, cosy, playful and occasionally whimsical.

## 1.3 Core Design Pillars

1. **Creature attachment:** Every Daemon should feel like an individual with its own personality, preferences and behaviours.
2. **Cosy gameplay:** No combat, stressful timers or punishing mechanics. The experience should be relaxing.
3. **A living environment:** Daemons should move around and interact autonomously.
4. **Meaningful progression:** Players gradually expand their daycare, discover new species, breed Daemons and improve facilities.
5. **Hybrid gameplay:** The game should reward both short active sessions and occasional check-ins.
6. **Original creature designs:** All Daemons, names, artwork, animations and terminology must be original.

## 1.4 Target Experience

A typical player session might look like this:

1. Open Daemon Daycare and see what the Daemons have been doing.
2. Check whether anyone is hungry, tired or unhappy.
3. Feed Daemons their favourite foods.
4. Pet a Daemon or play with it.
5. Check on guest bookings.
6. Collect resources or complete daycare activities.
7. Check whether any Daemon Eggs are ready to hatch.
8. Make improvements to the daycare.
9. Leave the game, allowing time-based progression to continue.

---

# 2. Starter Species

The initial release will feature exactly three starter species.

These are the canonical starter species and must be treated as the source of truth throughout development.

Each starter represents one of the three initial elemental affinities: Grass, Fire and Water.

## 2.1 Borkchoy

**Element:** Grass  
**Animal inspiration:** Dog  
**Theme:** Vegetable / bok choy

A small, adorable dog-like Daemon with vegetable-inspired features.

### Appearance

- Dog-like body and proportions.
- Green leafy ears or foliage around its head.
- Small vegetable-inspired details, such as a bok choy-shaped sprout or leafy growth on its back.
- Green and cream colour palette.
- Expressive eyes and a friendly face.

### Personality

- Loyal
- Affectionate
- Curious
- Slightly mischievous

### Behaviour

- Wags its tail when happy.
- Sniffs flowers and plants.
- Digs around grassy areas.
- Follows Daemons or objects that interest it.
- Rolls over when being petted.
- May occasionally nap in sunny spots.

### Preferences

- Favourite food: Sweet berries and vegetable treats.
- Preferred habitat: Meadows, gardens and grassy areas.
- Enjoys: Exploring, digging and being petted.

## 2.2 Salamber

**Element:** Fire  
**Animal inspiration:** Salamander / lizard  
**Theme:** Flame and lava

A small lizard-like Daemon with a warm, molten appearance.

### Appearance

- Salamander or gecko-like body.
- Orange, red and dark volcanic colour palette.
- Glowing markings resembling molten lava.
- Small flame-like details around its head or tail.
- Warm, expressive eyes.

### Personality

- Energetic
- Mischievous
- Adventurous
- Playful

### Behaviour

- Flicks its tail when excited.
- Occasionally emits small sparks.
- Seeks out warm places to sleep.
- Runs around more frequently than other Daemons.
- May curl up beside warm objects.
- Leaves tiny glowing footprints or sparks as an occasional visual effect.

### Preferences

- Favourite food: Spicy berries and roasted treats.
- Preferred habitat: Warm environments, volcanic rocks and sunny areas.
- Enjoys: Running, playing and warm resting spots.

## 2.3 Krambit

**Element:** Water  
**Animal inspiration:** Crab  
**Theme:** Karambit-inspired claws

A cute crab Daemon distinguished by its oversized, curved claws inspired by karambit blade shapes.

The design should be playful and friendly rather than aggressive or weapon-like.

### Appearance

- Rounded crab-like body and shell.
- Two oversized crescent-shaped claws.
- Claws curve inward and have distinctive hooked silhouettes.
- Small sideways-walking legs.
- Blue and teal colour palette, potentially with sandy or coral-coloured accents.
- Expressive eyes and a small, charming face.

### Claw design

The claws are Krambit's defining visual feature.

They may have slightly different proportions:

- One larger claw used for digging, gathering and manipulating objects.
- One smaller claw used for grooming, playing and interacting.

The claws should remain recognisable in the creature's small pixel-art sprite.

### Personality

- Confident
- Mischievous
- Playful
- Secretly affectionate
- Slightly territorial

### Behaviour

- Walks sideways.
- Clicks its claws when excited.
- Waves its claws when happy.
- Hides inside its shell when nervous.
- Digs in sand.
- Picks up small objects with its claws.
- May wave its claws when asking for attention.

### Preferences

- Favourite food: Seaweed, aquatic fruits and shell-based treats.
- Preferred habitat: Sandy beaches, shallow water and rocky pools.
- Enjoys: Digging, collecting objects and playing near water.

## 2.4 Species Design Requirements

Each species must have:

- Unique idle animation.
- Unique walking animation.
- Eating animation.
- Sleeping animation.
- Petting or affection reaction.
- At least one distinctive personality animation.
- Species-specific favourite foods.
- Preferred habitat.
- Species-specific sound effects where appropriate.

The three species should have immediately distinguishable silhouettes.

Do not make them recolours of the same base sprite.

The starter species should initially have one base form each. Evolution and additional forms can be introduced in later milestones.

## 2.5 Evolutions

Each starter has two evolutions. An evolution is a **new body plan**, not the previous form with parts added: silhouette,
posture and palette all change. Forms are bigger with each stage (48 → 56–68 → 72–80 px wide). Evolved forms face left
in their art and are flipped in-game when walking right.

Resident Daemons evolve as their bond grows (bond level rises every 10 pets). **Stage 2 at 20 pets (Bond Lv 3), stage 3 at
40 pets (Bond Lv 5).** Guest Daemons never evolve. The values are prototype defaults and should be tuned.

| Line | Stage 1 | Stage 2 | Stage 3 |
|---|---|---|---|
| Grass | **Borkchoy** — chubby front-view pup with a bok-choy crown | **Barkale** — lean side-view hound; the bok choy becomes a leafy back-pack, kale ruff, long plumed tail | **Howlettuce** — regal wolf with a peacock fan of lettuce and bok-choy leaves, yellow blossoms, drifting petals |
| Fire | **Salamber** — chunky gecko with a flame-tipped tail | **Magmander** — long serpentine charcoal fire salamander with lava blotches, axolotl-like flame gills, a dorsal fire fin | **Calderander** — colossal rock beast carrying an erupting volcano with lava rivers and a smoke plume |
| Water | **Krambit** — round front-view crab with crescent claws | **Krambrine** — armoured side-view lobster-crab with scimitar claws, antennae and a fan tail | **Krambarnacle** — walking reef fortress: coral spires, barnacles, a gold-set pearl, bioluminescent speckles, huge gilded blades |

Evolutions keep the line's element, personality and favourite food. Each form has its own idle, walk, sleep and happy
animations.

## 2.6 Additional Lines

Beyond the three canonical starters, three more lines exist for Electric, Bug and Flying Daemons. They follow the same
rules as 2.5 (new body plan per stage, 48 → 56–68 → 72–80 px, evolved forms face left, evolve at 20 / 40 pets). They are
not starters: they arrive as **Guest Daemons**, and become residents through **gift eggs** (a trainer delighted by a
3-star stay may leave an egg of their Daemon's species) or by breeding with a compatible resident.

| Line | Stage 1 | Stage 2 | Stage 3 | Favourite foods |
|---|---|---|---|---|
| Electric | **Fuzzap** — front-view lamb in static-charged wool, bolt-shaped tuft and little gold horns | **Voltram** — side-view ram, crackling wool, curled gold horn, bolt tail | **Tempestram** — colossal storm ram with a thundercloud mane, spiral horns and lightning arcing between the tips | Spark Seed, Roasted Chestnut |
| Bug | **Dotlet** — round ladybird-style beetle with a cream face and amber-knobbed antennae; flutters tiny wings when happy | **Stagarab** — emerald stag beetle with gilt wing-case edges and long curved mandibles | **Titanthorn** — colossal bronze rhinoceros beetle, gilded plates set with glowing amber gems | Honey Drop, Leaf Salad |
| Flying | **Chirpuff** — round blue chick with a feather tuft and stubby flapping wings | **Gustrel** — sleek swallow with a forked tail and a flapping wing | **Zephyrion** — stately wind-bird with a feather-fan crest, ribbon tail and a gem on its chest | Cloud Biscuit, Sweet Berry |

Breeding groups: Fuzzap and Chirpuff share *storm* (they can interbreed); Dotlet shares *land* with Borkchoy and Salamber.

---

# 3. Gameplay Systems

## 3.1 Daemon Ownership

There are two primary ownership categories.

### Guest Daemons

Guest Daemons belong to NPC trainers who temporarily entrust them to the daycare.

They have:

- An owner/trainer identity.
- A booking duration.
- Care requirements.
- A departure date.
- A reward for successful care.

The player must return Guest Daemons when their bookings end.

Guest Daemons should not be permanently owned by the player.

### Resident Daemons

Resident Daemons permanently belong to the player.

They can:

- Be freely cared for.
- Form relationships with other residents.
- Participate in breeding.
- Produce offspring.
- Be moved between habitats.
- Participate in future activities and events.

### Offspring

Daemons born from breeding are permanently owned by the player.

Their parentage should be recorded.

---

## 3.2 Daemon Needs

Every Daemon has several needs that change over time.

| Attribute | Description |
|---|---|
| Hunger | How hungry the Daemon is |
| Happiness | General emotional wellbeing |
| Energy | Determines whether the Daemon wants to rest |
| Cleanliness | How clean the Daemon is |
| Health | General physical wellbeing |
| Affection | Relationship strength with the player |

Attributes should generally be represented as values between 0 and 100.

### Hunger

- Decreases gradually over time.
- Feeding increases hunger satisfaction.
- Different foods can provide different amounts of satisfaction.
- Favourite foods provide additional happiness or affection.
- Feeding consumes an inventory item.

### Happiness

Affected by:

- Petting.
- Playing.
- Favourite foods.
- Social interactions.
- Habitat suitability.
- Neglected needs.

### Energy

- Decreases while awake and active.
- Sleeping restores energy.
- Daemons with low energy seek sleeping areas.
- Sleeping Daemons should display appropriate animations.

### Cleanliness

- Decreases gradually.
- Can be restored through grooming or bathing.
- Dirty Daemons may become unhappy.
- Certain habitats or activities may affect cleanliness.

### Health

- Primarily affected by prolonged neglect of other needs.
- Should not decrease rapidly.
- Can be restored through appropriate care.
- Avoid introducing complicated medical mechanics in the MVP.

### Affection

Tracks the bond between an individual Daemon and the player.

- Petting increases affection.
- Feeding favourite foods may increase affection.
- Playing increases affection.
- Neglect may gradually reduce the rate of affection gain, but should not aggressively punish players.

---

# 4. Daemon Personalities and Relationships

Each Daemon should have a personality that influences its behaviour.

Initial personality traits may include:

- Playful
- Lazy
- Curious
- Shy
- Energetic
- Affectionate
- Mischievous
- Independent

Personality should affect:

- Movement frequency.
- Preferred activities.
- Likelihood of interacting with other Daemons.
- Reactions to petting.
- Preferred resting locations.
- Breeding compatibility or social preferences, if appropriate.

Daemons should also be able to form relationships with one another.

Examples:

- Friends: Frequently play together.
- Close friends: Seek each other out and rest nearby.
- Rivals: Occasionally avoid or compete with one another.
- Breeding partners: Have established compatibility.

Relationships should develop through repeated positive interactions.

Advanced relationship mechanics are not required for the MVP.

---

# 5. Daemon Breeding

Breeding is a major long-term progression system.

It should support both natural and supervised breeding.

## 5.1 Natural Breeding

Compatible resident Daemons may naturally become interested in breeding.

Conditions could include:

- Both Daemons are eligible adults.
- They are compatible.
- They have sufficient happiness.
- They have an established relationship.
- They share an appropriate habitat.
- They have access to suitable environmental conditions.

Natural breeding should happen occasionally rather than constantly.

The player should be able to observe the relationship developing.

## 5.2 Supervised Breeding

Players can manually initiate breeding through a dedicated nursery facility.

The player selects two eligible resident Daemons.

The system checks:

- Compatibility.
- Eligibility.
- Breeding cooldowns.
- Any required resources.

The player receives feedback on the breeding attempt.

Supervised breeding should provide more control than natural breeding, but should not guarantee a successful outcome every time.

## 5.3 Daemon Eggs

Successful breeding produces a Daemon Egg.

Eggs have:

- Parent IDs.
- Species or offspring inheritance data.
- Incubation progress.
- Creation timestamp.
- Hatch status.

Eggs should be placed in a nursery or incubator.

Incubation progresses over real time.

Players may interact with eggs to:

- Check progress.
- Keep them warm.
- Improve incubation conditions.
- Receive hatching notifications within the game.

## 5.4 Offspring Inheritance

Offspring should potentially inherit characteristics from their parents.

Possible inherited characteristics:

- Species.
- Colour variations.
- Patterns.
- Cosmetic features.
- Personality tendencies.

The initial breeding system should be relatively simple.

Avoid implementing complicated genetic algorithms during the first version.

---

# 6. Evolution and Daemon Progression

Evolution is a future progression system.

Daemons may evolve through:

- Age.
- Happiness.
- Affection.
- Environmental conditions.
- Special items.
- Milestones.

Evolution should be species-specific.

Evolution should not simply be a generic level-up system.

Future designs may introduce branching evolution paths.

The MVP does not require evolution.

---

# 7. Daycare Management

The player operates a daycare business.

The daycare earns resources through caring for Guest Daemons and providing services.

## 7.1 Guest Bookings

NPC trainers can leave their Daemons at the daycare.

Each booking includes:

- Guest Daemon.
- Trainer identity.
- Booking duration.
- Care requirements.
- Payment or reward.
- Completion status.

At the end of the booking, the player receives a reward based on the quality of care.

Guest Daemons must be returned to their trainers.

## 7.2 Daycare Reputation

The daycare develops a reputation based on:

- Guest satisfaction.
- Daemon wellbeing.
- Successful bookings.
- Facility quality.
- Available services.

Higher reputation can unlock:

- More bookings.
- More demanding clients.
- Better rewards.
- Additional facilities.
- New Daemon species.

## 7.3 Services

Potential services include:

- Standard daycare.
- Grooming.
- Special feeding.
- Training and play sessions.
- Breeding services.
- Egg incubation.

## 7.4 Economy

The game should have a simple resource economy.

Possible resources:

- Coins: Main currency.
- Food: Used to feed Daemons.
- Berries: Ingredients for treats.
- Materials: Used for facility upgrades.
- Special items: Used for breeding, evolution and cosmetics.

Players earn currency through bookings and services.

Players spend currency on:

- Food.
- Decorations.
- Facilities.
- Toys.
- Habitat improvements.
- Cosmetic customisation.

The economy should be forgiving and should not pressure players into constant activity.

---

# 8. Facilities and Habitats

The daycare should be expandable.

Potential facilities:

| Facility | Purpose |
|---|---|
| Feeding Station | Stores and distributes food |
| Sleeping Area | Allows Daemons to rest |
| Playground | Provides entertainment |
| Pond | Water habitat and aquatic activities |
| Garden | Grows berries and vegetables |
| Nursery | Houses eggs |
| Grooming Station | Restores cleanliness |
| Breeding Area | Enables supervised breeding |
| Training Area | Future Daemon activities |

Habitats should influence Daemon happiness and behaviour.

Examples:

- Borkchoy prefers grassy and garden environments.
- Salamber prefers warm, sunny and rocky environments.
- Krambit prefers shallow water, sandy areas and rocky pools.

Future updates can add additional habitats and species.

---

# 9. Idle Simulation and Time Progression

The game must support both active and offline progression.

## 9.1 Real-Time Progression

Daemon needs change according to elapsed real time.

Examples:

- Hunger decreases.
- Energy decreases while awake.
- Cleanliness gradually decreases.
- Eggs incubate.
- Bookings progress.
- Plants grow.
- Facilities complete upgrades.

## 9.2 Offline Progression

When the player closes the game, the game records the last simulation timestamp.

When the player returns:

1. Calculate the elapsed time.
2. Apply time-based changes.
3. Progress bookings, eggs and crops.
4. Update Daemon needs.
5. Restore the resulting state.

Offline progression must not depend on a continuously running server.

The simulation should be deterministic wherever possible.

Use timestamps rather than relying on browser timers to track elapsed time.

Do not simulate every missed animation or movement event while offline.

## 9.3 Balance

Initial balancing values are provisional.

Suggested starting values:

| Attribute | Starting behaviour |
|---|---|
| Hunger | Decreases approximately 8 points/hour |
| Happiness | Decreases approximately 2 points/hour |
| Energy | Decreases approximately 7 points/hour while awake |
| Cleanliness | Decreases approximately 3 points/hour |
| Feeding | Restores approximately 25–40 hunger |
| Petting | Adds approximately 2–4 affection |
| Sleeping | Restores approximately 12 energy/hour |

Health should only be affected under adverse conditions.

All values must be configurable and playtested.

Test offline progression across:

- 1 hour.
- 8 hours.
- 24 hours.
- 72 hours.

The game should not punish players for taking breaks.

---

# 10. World and Visual Design

## 10.1 Camera

The game uses a fixed top-down camera.

The environment should be viewed from above, with enough perspective to give buildings, trees and objects depth.

## 10.2 Art Style

Modern pixel art.

Visual characteristics:

- Detailed shading.
- Expressive Daemon faces.
- Warm and inviting colours.
- Distinctive silhouettes.
- Smooth-looking animations despite pixel constraints.
- Consistent pixel density.

Avoid overly simplistic or generic pixel art.

## 10.3 Pixel Specifications

Initial art guidelines:

| Asset | Target dimensions |
|---|---|
| Base environment tile | 32 × 32 px |
| Daemon sprite | Approximately 32–48 px tall |
| Daemon portrait | 96 × 96 px |
| Small object | 32–48 px |
| Large object | 64–96 px |
| UI icon | 16–32 px |

Use nearest-neighbour scaling to preserve pixel-art sharpness.

Daemon animations should initially target approximately 6–10 FPS.

## 10.4 Daycare Environment

The initial environment should contain:

- Main open grassy area.
- Daycare building.
- Sleeping corner.
- Feeding station.
- Playground.
- Small pond.
- Flowers and trees.
- Fences and paths.
- A few decorative objects.

The environment should feel cosy and lived-in.

## 10.5 Environmental Animation

Possible environmental animations:

- Moving leaves.
- Flowers swaying.
- Water ripples.
- Small insects.
- Day/night lighting changes.
- Weather effects in future updates.

---

# 11. Daemon Interaction

Daemon interactions are central to the game.

## 11.1 Selection

The player taps or clicks a Daemon to select it.

A selected Daemon should have a subtle visual indicator.

A profile panel displays:

- Name.
- Species.
- Ownership status.
- Needs.
- Personality.
- Age.
- Affection.
- Current activity.

## 11.2 Petting

The player can pet a selected Daemon.

Petting should:

- Trigger a unique reaction animation.
- Increase happiness.
- Increase affection.
- Play an appropriate sound effect.

Some Daemons may have unique reactions.

Examples:

- Borkchoy rolls over.
- Salamber wiggles its tail and emits sparks.
- Krambit waves its claws and clicks them happily.

## 11.3 Feeding

The player selects food from inventory and gives it to a Daemon.

The Daemon should:

- Move towards the food if appropriate.
- Play an eating animation.
- React differently to favourite and disliked foods.
- Update its hunger.
- Consume the item from inventory.

## 11.4 Autonomous Behaviour

Daemons should not remain stationary.

They should autonomously:

- Wander around.
- Find resting spots.
- Seek food when hungry.
- Sleep when tired.
- Play with toys.
- Interact with nearby Daemons.
- React to environmental objects.

Behaviour should be influenced by needs and personality.

---

# 12. User Interface

The UI should be designed for both desktop and mobile.

## 12.1 Main Game Screen

The main screen displays:

- Daycare environment.
- Daemons moving around.
- Player currency.
- Current time or day.
- Navigation buttons.
- Notifications for important events.

## 12.2 Main Navigation

Initial navigation structure:

| Screen | Purpose |
|---|---|
| Home | Main daycare environment |
| Daemons | View all owned and guest Daemons |
| Bookings | Manage guest bookings |
| Nursery | Manage eggs and breeding |
| Shop | Purchase food, toys and decorations |
| Daemon Journal | Collection and discovery records |

Not every screen needs to exist in the MVP.

## 12.3 Daemon Profile

A Daemon profile should include:

- Portrait.
- Name.
- Species.
- Ownership.
- Hunger.
- Happiness.
- Energy.
- Cleanliness.
- Health.
- Affection.
- Personality.
- Favourite food.
- Current activity.

## 12.4 Interaction Design

- Tap a Daemon to select it.
- Tap the selected Daemon to open its interaction options.
- Tap empty ground to dismiss selection.
- Tap objects to interact with them.
- Provide clear feedback for successful actions.
- Keep important actions accessible on mobile.

---

# 13. Collection and Discovery

Players should have a **Daemon Journal**.

It records:

- Discovered species.
- Owned Daemons.
- Daemon offspring.
- Eggs hatched.
- Evolution discoveries.
- Rare appearances.
- Important milestones.

The journal should encourage exploration and collection without requiring competitive mechanics.

Future updates can introduce more Daemon species and rare cosmetic variations.

---

# 14. Technical Architecture

## 14.1 Hosting Requirements

The application must be hostable entirely through GitHub Pages.

GitHub Pages serves static files only. It must not be treated as a backend server.

The core game must function without a custom backend.

No paid hosting or recurring infrastructure costs should be required for the core gameplay.

## 14.2 Technology Stack

### Frontend

- React
- TypeScript
- Vite
- Phaser 3

### Testing

- Vitest for unit tests.
- Playwright for browser-level tests.

### Local Persistence

- IndexedDB as the primary save mechanism.
- Versioned save format.
- JSON export and import for manual backup.

### Optional Cloud Persistence

- Supabase Authentication.
- Supabase PostgreSQL.
- Supabase Row Level Security.

Cloud saves should be an optional enhancement, not a requirement for playing.

## 14.3 React and Phaser Responsibilities

React handles:

- Menus.
- Navigation.
- Inventory.
- Daemon profiles.
- Settings.
- Bookings.
- Shop.
- Other interface panels.

Phaser handles:

- Game world rendering.
- Daemon sprites.
- Daemon movement.
- Animations.
- Camera.
- Tilemap.
- Collision.
- World interactions.

The domain layer should be independent of both React and Phaser.

Use a clearly defined interface for communication between React and Phaser.

Avoid tightly coupling game rules to Phaser scenes.

## 14.4 Suggested Project Structure

```text
public/
  assets/
    creatures/
      borkchoy/
      salamber/
      krambit/
    environments/
    objects/
    ui/
    audio/

src/
  app/
  components/
  game/
    scenes/
      BootScene.ts
      PreloadScene.ts
      DaycareScene.ts
    entities/
    systems/
    objects/
    GameManager.ts
  domain/
    creatures/
    care/
    breeding/
    relationships/
    economy/
    bookings/
    simulation/
  persistence/
    indexedDb/
    supabase/
    migrations/
  hooks/
  stores/
  types/
  utils/

tests/
  unit/
  integration/
  e2e/

docs/
  GDD.md
  ART_BIBLE.md
  TECHNICAL_DESIGN.md
  GAME_BALANCING.md
```

This is a suggested structure, not a requirement to create every directory immediately.

Use Daemon terminology in code where it improves clarity, but retain `creatures/` as a valid technical directory name if that makes the architecture more conventional. The in-game terminology must consistently use Daemon.

## 14.5 Domain Data Models

### Daemon

```typescript
interface Daemon {
  id: string;
  speciesId: string;
  nickname: string;

  ownership: "resident" | "guest";

  needs: {
    hunger: number;
    happiness: number;
    energy: number;
    cleanliness: number;
    health: number;
    affection: number;
  };

  personality: string[];
  preferences: {
    favouriteFoods: string[];
    preferredHabitats: string[];
  };

  location: {
    x: number;
    y: number;
  };

  lifecycle: {
    acquiredAt: number;
    lastSimulatedAt: number;
    birthDate?: number;
    parentIds?: string[];
  };

  status: "active" | "sleeping" | "away";
}
```

### Species Definition

```typescript
interface SpeciesDefinition {
  id: string;
  name: string;
  element: "grass" | "fire" | "water";

  description: string;

  baseNeeds: {
    hungerDecayRate: number;
    happinessDecayRate: number;
    energyDecayRate: number;
    cleanlinessDecayRate: number;
  };

  preferredHabitats: string[];
  favouriteFoods: string[];

  breedingGroupIds: string[];

  assets: {
    spriteSheet: string;
    portrait: string;
  };
}
```

Species definitions should be data-driven so additional Daemon species can be added without changing core game logic.

## 14.6 Simulation Architecture

Create a domain-level simulation function:

```typescript
simulateGame(
  state: GameState,
  now: number
): SimulationResult
```

The simulation should:

1. Calculate elapsed time.
2. Update Daemon needs.
3. Update egg incubation.
4. Update booking progress.
5. Update crop growth.
6. Update other time-dependent systems.
7. Clamp attributes to valid ranges.
8. Return the updated game state and relevant events.

Keep simulation logic independent of rendering and browser lifecycle.

Use deterministic calculations wherever possible.

Do not use Phaser's animation delta as the source of truth for Daemon needs or offline progression.

## 14.7 Local Persistence

IndexedDB is the primary source of truth for the local game.

Requirements:

- Save game state.
- Load game state.
- Version save data.
- Handle save migrations.
- Export save data as JSON.
- Import save data from JSON.
- Handle corrupted or invalid save data gracefully.

Save important state changes without excessive disk writes.

## 14.8 Supabase Cloud Saves

Supabase is optional.

Potential tables:

- profiles
- game_saves

Additional tables may be introduced if a genuine requirement emerges.

Prefer storing a versioned game-state snapshot initially rather than normalising every game object into separate tables.

Each save should have:

- User ID.
- Save data.
- Save version.
- Revision number.
- Updated timestamp.

Enable Row Level Security so users can only access their own saves.

Implement conflict detection before allowing cloud saves to overwrite local data.

Do not assume client-side game data is tamper-proof.

The game must remain fully playable without Supabase credentials or an internet connection.

---

# 15. PWA Requirements

The game should be installable on supported mobile devices.

Requirements:

- Web app manifest.
- Service worker.
- Offline asset caching.
- Appropriate application icons.
- Responsive layout.
- Mobile-friendly touch controls.
- Support for desktop browsers.
- Appropriate viewport configuration.

Core gameplay and local saves must work offline after the initial application load.

Avoid depending on push notifications for essential game functionality.

---

# 16. MVP Scope

The first playable version should be intentionally small.

The goal is to establish a working Daemon daycare before introducing complicated management systems.

## 16.1 MVP Features

### Environment

- One top-down daycare environment.
- Indoor/outdoor areas if practical.
- Tilemap and collision.
- Camera and scaling.
- Basic day/night variation.
- Simple environmental animations.

### Daemons

- Borkchoy.
- Salamber.
- Krambit.
- One base form per species.
- Idle animation.
- Walking animation.
- Eating animation.
- Sleeping animation.
- Petting reaction.
- Autonomous wandering.
- Daemon selection.

### Care

- Hunger.
- Happiness.
- Energy.
- Cleanliness.
- Basic health.
- Affection.
- Feeding.
- Petting.
- Sleeping.
- Favourite food reactions.

### Inventory

- Basic food inventory.
- Feeding station.
- Simple toys.
- Basic interaction feedback.

### Persistence

- IndexedDB save/load.
- Offline progression.
- Save versioning.
- JSON export/import.

### Application

- React interface.
- Phaser game scene.
- Responsive mobile and desktop layout.
- PWA support.
- GitHub Pages deployment.
- Offline asset caching.
- Basic sound effects.

## 16.2 Explicitly Excluded From MVP

Do not implement these during the initial MVP:

- Guest bookings.
- Daycare revenue and reputation.
- Breeding.
- Eggs and incubation.
- Advanced Daemon relationships.
- Evolution.
- Rescue and adoption systems.
- Multiple environments or habitats.
- Complex minigames.
- Supabase cloud saves.
- Multiplayer.
- Trading.
- Competitive leaderboards.
- Monetisation.

These features should be added in later milestones.

---

# 17. Development Milestones

Development should be incremental. Each milestone should produce a working application.

## Milestone 1 — Project Foundation

- Set up Vite, React and TypeScript.
- Install and configure Phaser 3.
- Configure Vitest.
- Configure linting and formatting.
- Set up the initial project structure.
- Configure GitHub Pages deployment and repository subpath handling.
- Create a responsive application viewport.
- Create Phaser boot, preload and daycare scenes.
- Display a placeholder top-down environment.

**Deliverable:** A working React + Phaser application deployed to GitHub Pages.

## Milestone 2 — Game Environment

- Build the initial tilemap.
- Configure camera and scaling.
- Add collision.
- Add placeholder objects.
- Implement basic environmental interactions.
- Verify mobile and desktop rendering.

**Deliverable:** A navigable daycare environment.

## Milestone 3 — Daemon Entities

- Implement species definitions for Borkchoy, Salamber and Krambit.
- Implement Daemon instances.
- Render placeholder sprites.
- Add idle and walking animations.
- Implement autonomous wandering.
- Add Daemon selection.
- Add a basic Daemon profile panel.

**Deliverable:** Three Daemons that can move around and be selected.

## Milestone 4 — Care Mechanics

- Implement Daemon needs.
- Implement feeding.
- Implement petting.
- Implement sleeping.
- Implement cleanliness.
- Add favourite food reactions.
- Add basic sound and animation feedback.

**Deliverable:** A playable Daemon-care loop.

## Milestone 5 — Simulation and Persistence

- Implement timestamp-based simulation.
- Implement offline progression.
- Implement IndexedDB save/load.
- Implement save versioning.
- Implement JSON backup and restore.
- Add tests for simulation and persistence.

**Deliverable:** A persistent game that continues progressing while closed.

## Milestone 6 — Visual Polish

- Replace placeholders with original pixel art.
- Add Daemon animations.
- Add environmental animations.
- Add day/night changes.
- Add sound effects.
- Improve mobile interaction.
- Optimise performance.

**Deliverable:** A polished initial playable release.

## Milestone 7 — Daycare Management

- Introduce Guest Daemons.
- Introduce trainer identities.
- Implement bookings.
- Implement booking rewards.
- Implement daycare reputation.
- Introduce basic services and expenses.

**Deliverable:** The daycare management loop.

## Milestone 8 — Breeding and Nursery

- Implement breeding eligibility.
- Implement natural breeding.
- Implement supervised breeding.
- Introduce Daemon Eggs.
- Implement incubation.
- Implement hatching.
- Record parentage.

**Deliverable:** A functional breeding and offspring system.

## Milestone 9 — Advanced Progression

- Implement personality-driven behaviour.
- Introduce Daemon relationships.
- Introduce additional habitats.
- Implement evolution.
- Introduce additional Daemon species.
- Introduce Daemon Journal.
- Add events and activities.

**Deliverable:** Expanded long-term gameplay.

## Milestone 10 — Optional Cloud Saves

- Integrate Supabase Authentication.
- Implement cloud save storage.
- Implement save synchronisation.
- Implement conflict detection.
- Configure Row Level Security.
- Test local-only and cloud-enabled modes.

**Deliverable:** Optional cross-device cloud saves.

---

# 18. Testing and Acceptance Criteria

## 18.1 Unit Tests

Use Vitest for domain-level tests.

Initial tests should cover:

- Hunger decay.
- Happiness decay.
- Energy decay.
- Feeding.
- Petting.
- Sleeping.
- Attribute clamping.
- Offline progression.
- Elapsed-time calculations.
- Inventory consumption.
- Save migrations.

## 18.2 End-to-End Tests

Use Playwright for basic browser-level tests.

Test scenarios:

1. Application loads successfully.
2. Daycare environment is rendered.
3. Daemons appear in the environment.
4. Player can select a Daemon.
5. Player can feed a Daemon.
6. Inventory decreases after feeding.
7. Hunger increases after feeding.
8. Player can pet a Daemon.
9. Player can save and reload the game.
10. Daemon needs progress after elapsed time.

## 18.3 MVP Acceptance Criteria

The MVP is considered complete when:

- The game works on desktop and mobile browsers.
- All three starter species are represented.
- Daemons can wander autonomously.
- Daemons can be selected.
- Daemon profiles display their needs.
- Feeding works correctly.
- Petting works correctly.
- Sleeping restores energy.
- Daemon needs progress with elapsed time.
- Game state persists after reload.
- Offline progression works.
- Save export/import works.
- The core game works without a backend.
- The application deploys correctly to GitHub Pages, including when hosted under a repository subpath.
- The application remains performant with multiple Daemons on screen.

---

# 19. Art and Intellectual Property Guidelines

All game assets must be original or appropriately licensed.

Daemon Daycare must establish its own visual identity.

Requirements:

- Original Daemon designs.
- Original species names.
- Original sprites and animations.
- Original UI icons.
- Original environmental artwork.
- Original sound effects or appropriately licensed audio.
- Maintain an asset provenance and licence record.

Do not use existing commercial creature-game assets, sprites, artwork, logos, music or character names.

Do not reproduce recognisable copyrighted creature designs.

The three starter species must retain their own distinctive designs:

- Borkchoy: Vegetable-themed dog.
- Salamber: Flame/lava salamander or lizard.
- Krambit: Crab with karambit-inspired crescent claws.

The working title Daemon Daycare should be checked for naming and trademark conflicts before public release.

---

# 20. Development Principles and Constraints

The following principles should guide all implementation decisions.

1. **Local-first:** The game must work without an account or backend.
2. **Static hosting:** Core gameplay must be compatible with GitHub Pages.
3. **Zero recurring infrastructure cost:** Avoid requiring paid servers or always-on backend services.
4. **Separation of concerns:** Keep React, Phaser and domain logic separate.
5. **Data-driven species:** New Daemons should be added through species definitions and assets rather than extensive changes to game logic.
6. **Incremental implementation:** Implement only what the current milestone requires.
7. **Testable domain logic:** Simulation, care and breeding rules should be testable without rendering the game.
8. **Mobile-friendly:** Design interactions for touchscreens from the beginning.
9. **Offline-friendly:** Essential gameplay must not require network access.
10. **No premature complexity:** Avoid implementing advanced systems before the core Daemon-care loop is enjoyable.

---

# 21. Immediate Implementation Task

Begin with **Milestone 1 — Project Foundation**.

The first implementation task should:

- Set up Vite, React and TypeScript.
- Install Phaser 3.
- Configure Vitest.
- Establish the initial project structure.
- Create BootScene, PreloadScene and DaycareScene.
- Create a placeholder top-down daycare environment.
- Configure responsive scaling for mobile and desktop.
- Configure GitHub Pages deployment, including the repository base path.
- Verify that the application works locally and after deployment.

Do not implement Daemon simulation, breeding, economy, Supabase or other gameplay systems yet.

Use placeholder graphics for the initial environment.

The immediate objective is to establish a clean, working foundation on which the rest of Daemon Daycare can be built.