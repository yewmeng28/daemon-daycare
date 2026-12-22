import Phaser from "phaser";
import { assetUrl } from "../../utils/assetUrl";
import { ALL_FORMS } from "../../domain/creatures/species";

interface AnimMeta {
  frames: number;
  fps: number;
  size: [number, number];
}

export const ANIM_NAMES = ["idle", "walk", "sleep", "happy"] as const;

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super("Preload");
  }

  preload(): void {
    const bar = this.add.rectangle(this.scale.width / 2 - 100, this.scale.height / 2, 0, 8, 0xffffff).setOrigin(0, 0.5);
    this.load.on("progress", (p: number) => (bar.width = 200 * p));

    this.load.image("bg", assetUrl("assets/env/daycare_bg.png"));
    this.load.image("props", assetUrl("assets/env/props.png"));
    this.load.json("layout", assetUrl("assets/env/layout.json"));
    this.load.json("anims", assetUrl("assets/anim/anims.json"));
  }

  create(): void {
    // second pass: sprite sheets need the frame sizes from anims.json
    const meta = this.cache.json.get("anims") as Record<string, Record<string, AnimMeta>>;
    for (const { form } of ALL_FORMS) {
      for (const name of ANIM_NAMES) {
        const m = meta[form.art][name];
        this.load.spritesheet(`${form.art}_${name}`, assetUrl(`assets/anim/${form.art}_${name}.png`), {
          frameWidth: m.size[0],
          frameHeight: m.size[1],
        });
      }
    }
    this.load.once("complete", () => {
      for (const { form } of ALL_FORMS) {
        for (const name of ANIM_NAMES) {
          const m = meta[form.art][name];
          this.anims.create({
            key: `${form.art}_${name}`,
            frames: this.anims.generateFrameNumbers(`${form.art}_${name}`, { start: 0, end: m.frames - 1 }),
            frameRate: m.fps,
            repeat: -1,
          });
        }
      }
      this.scene.start("Daycare");
    });
    this.load.start();
  }
}
