import { describe, expect, it } from "vitest";
import { assetUrl } from "../../src/utils/assetUrl";
import { isInFront } from "../../src/utils/depth";
import { SPECIES, SPECIES_IDS } from "../../src/domain/creatures/species";

describe("assetUrl", () => {
  it("respects a repository subpath base", () => {
    expect(assetUrl("assets/a.png", "/daemon-daycare/")).toBe("/daemon-daycare/assets/a.png");
    expect(assetUrl("/assets/a.png", "/daemon-daycare")).toBe("/daemon-daycare/assets/a.png");
  });
  it("works with a relative base", () => {
    expect(assetUrl("assets/a.png", "./")).toBe("./assets/a.png");
  });
});

describe("depth sorting", () => {
  it("draws a daemon behind a prop until its feet pass the prop's base line", () => {
    expect(isInFront(230, 232)).toBe(false);
    expect(isInFront(240, 232)).toBe(true);
  });
});

describe("species table", () => {
  it("defines the three starters first, then the later lines", () => {
    expect(SPECIES_IDS).toEqual(["borkchoy", "salamber", "krambit", "fuzzap", "dotlet", "chirpuff"]);
    for (const id of SPECIES_IDS) expect(SPECIES[id].id).toBe(id);
  });
});
