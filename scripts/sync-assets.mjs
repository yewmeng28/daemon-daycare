// Copies the generated art (assets/{env,anim,ui}) into public/assets so Vite serves and bundles it.
// Regenerate the art first with the Python tools in tools/art if you changed it.
import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";

const out = "public/assets";
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const dir of ["env", "anim", "ui"]) {
  if (!existsSync(`assets/${dir}`)) throw new Error(`assets/${dir} missing - run the art tools first`);
  cpSync(`assets/${dir}`, `${out}/${dir}`, { recursive: true, filter: (s) => !s.endsWith(".gif") });
}
console.log("synced assets ->", out);
