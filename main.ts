// Duskline hand-in program (Node 22, standard library only).
// Copies the static game and its screenshots next to this file into the
// output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally),
// then writes dossier.json with the kit's vendored buildDossier so the
// judge reads exactly the files that were handed in. Running it twice
// writes the same bytes: no timestamps, no randomness, sorted inputs.
import { cpSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(out, { recursive: true });
for (const part of ["game", "screenshots"]) {
  cpSync(join(root, part), join(out, part), { recursive: true });
}

const dossier = buildDossier(root, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, "dossier.json"), dossier);
console.log("Duskline handed in: game/, screenshots/, dossier.json.");
