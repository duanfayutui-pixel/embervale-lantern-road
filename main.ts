// Embervale hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ — open game/index.html
// through any static server and it plays offline. This program copies
// game/ and screenshots/ into the grader's /output (or $MAKEFUN_OUTPUT_DIR
// locally) and writes dossier.json with the kit's buildDossier, using
// this competition's caps so a local run refuses exactly what the
// sealed gate would refuse.

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const COMPETITION_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry() {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, "game"), join(outputDir, "game"), { recursive: true });
  mkdirSync(join(outputDir, "screenshots"), { recursive: true });
  const shots = join(repoRoot, "screenshots");
  if (existsSync(shots)) {
    cpSync(shots, join(outputDir, "screenshots"), { recursive: true });
  }
}

function writeDossier() {
  const dossier = buildDossier(outputDir, COMPETITION_CAPS);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  return dossier.length;
}

try {
  copyEntry();
  const bytes = writeDossier();
  console.log(`Embervale handed in: game/, screenshots/ and dossier.json (${bytes} bytes) in ${outputDir}`);
} catch (error) {
  if (error instanceof DossierError) {
    console.error(`Dossier refused: ${error.message}`);
    console.error("Fix the named file, then run: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts");
  } else {
    console.error(error);
  }
  process.exitCode = 1;
}
