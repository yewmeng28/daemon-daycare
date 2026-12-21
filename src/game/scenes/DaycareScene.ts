import Phaser from "phaser";
import { SPECIES, SPECIES_IDS } from "../../domain/creatures/species";
import { depthFor, type Prop } from "../../utils/depth";

interface Layout {
  walk: [number, number, number, number];
  props: number[][]; // [x, y, w, h, baseY, atlasY]
}

/** Milestone 1: placeholder environment with the three starters standing around. No simulation yet. */
export class DaycareScene extends Phaser.Scene {
  constructor() {
    super("Daycare");
  }

  create(): void {
    const layout = this.cache.json.get("layout") as Layout;
    this.add.image(0, 0, "bg").setOrigin(0, 0);

    // tall props are depth-sorted against daemons by their base line (never walk "through" them)
    const atlas = this.textures.get("props");
    layout.props.forEach((q, i) => {
      const p: Prop = { x: q[0], y: q[1], w: q[2], h: q[3], baseY: q[4], atlasY: q[5] };
      const key = `prop${i}`;
      atlas.add(key, 0, 0, p.atlasY, p.w, p.h);
      this.add.image(p.x, p.y, "props", key).setOrigin(0, 0).setDepth(depthFor(p.baseY));
    });

    const spots = [
      [200, 250],
      [560, 270],
      [330, 330],
    ];
    SPECIES_IDS.forEach((id, i) => {
      const [x, y] = spots[i];
      this.add.ellipse(x, y, 28, 8, 0x1e143c, 0.28).setDepth(depthFor(y) - 0.5);
      const s = this.add.sprite(x, y + 2, `${id}_idle`).setOrigin(0.5, 1).setDepth(depthFor(y));
      s.setFlipX(SPECIES[id].flip);
      s.play(`${id}_idle`);
    });
  }
}
