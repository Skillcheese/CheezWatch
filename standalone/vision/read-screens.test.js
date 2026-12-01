import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { PNG } from "pngjs";
import { createCanvas, GlobalFonts } from "@napi-rs/canvas";
import { ICON_IDS, iconReferences, readSkillsPanel, readUnlocksPage } from "./read-screens.js";
import { digitTemplates } from "./digits.js";

// Icons and font are the game's assets, extracted by scripts/extract-icons.js
// and gitignored, so these tests skip on a fresh clone.
const ICONS = new URL("../icons/", import.meta.url);
const FONT = new URL("ChakraPetch-Bold.ttf", ICONS);
const hasAssets = fs.existsSync(FONT) && ICON_IDS.every((id) => fs.existsSync(new URL(`${id}.png`, ICONS)));
const skip = hasAssets ? false : "game icons/font not extracted (node scripts/extract-icons.js)";

const sample = (name) => PNG.sync.read(fs.readFileSync(new URL(`../../samples/${name}.png`, import.meta.url)));

let refs, templates;
function setup() {
  if (refs) return;
  const imgs = {};
  for (const id of ICON_IDS) imgs[id] = PNG.sync.read(fs.readFileSync(new URL(`${id}.png`, ICONS)));
  refs = iconReferences(imgs);
  GlobalFonts.registerFromPath(FONT.pathname.replace(/^\/(\w:)/, "$1"), "ChakraPetchGame");
  templates = digitTemplates((w, h) => createCanvas(w, h).getContext("2d"), "ChakraPetchGame");
}

const SKILL_ORDER = ["life", "spirit", "fish", "cook", "strike", "heft", "mine", "smith", "sight", "draw",
  "forage", "craft", "focus", "surge", "invoke", "imbue", "dodge", "defend", "farm", "brew", "slay", "vigor",
  "plunder", "barter", "delve", "fortify", "bard", "discover", "luck", "alms"];
const levelsOf = (values) => Object.fromEntries(SKILL_ORDER.map((s, i) => [s, values[i]]));

const SKILLS_EXPECTED = {
  "skills-blue": {
    total: 1997,
    levels: levelsOf([72, 74, 70, 73, 74, 75, 69, 68, 51, 51, 61, 58, 50, 50, 58, 57, 65, 65, 65, 72, 76, 69, 72, 64, 74, 71, 64, 68, 74, 87]),
  },
  "skills-brown": {
    total: 1038,
    levels: levelsOf([10, 1, 58, 58, 6, 6, 52, 46, 11, 11, 56, 49, 1, 1, 49, 44, 1, 1, 59, 56, 1, 58, 58, 51, 1, 56, 58, 55, 54, 70]),
  },
};

// The 4s of "44" touch, and the checksum used to "fix" that into wrong 60s.
SKILLS_EXPECTED["skills-touching"] = {
  total: 919,
  levels: levelsOf([10, 1, 44, 46, 1, 1, 44, 44, 1, 1, 46, 43, 1, 1, 45, 40, 1, 1, 57, 54, 1, 60, 52, 51, 1, 47, 66, 60, 57, 42]),
};

// Fortify past 99 shows three digits.
SKILLS_EXPECTED["100"] = {
  total: 1759,
  levels: levelsOf([55, 57, 67, 65, 56, 56, 50, 50, 47, 50, 65, 64, 45, 44, 52, 50, 49, 50, 70, 73, 61, 60, 60, 53, 54, 100, 53, 56, 71, 76]),
};

// A whole game window from after the Q1 update, panel in the bottom right.
const Q1_UPDATE = { window: "Screenshot 2026-11-27 212055", unlocks: "Screenshot 2026-11-27 212108" };
SKILLS_EXPECTED[Q1_UPDATE.window] = {
  total: 2174,
  levels: levelsOf([78, 81, 76, 78, 81, 80, 76, 75, 52, 51, 69, 65, 55, 55, 59, 65, 71, 70, 73, 82, 83, 77, 75, 66, 81, 75, 75, 75, 83, 92]),
};

for (const [name, want] of Object.entries(SKILLS_EXPECTED)) {
  test(`reads every level on ${name}`, { skip }, () => {
    setup();
    const got = readSkillsPanel(sample(name), refs, templates);
    assert.equal(got.total, want.total);
    assert.equal(got.checksum, "ok");
    assert.deepEqual(got.levels, want.levels);
    assert.deepEqual(got.warnings, []);
  });
}

const TOOLS3 = "T1 T2 T3";
const UNLOCKS_EXPECTED = {
  "unlocks-brown": {
    levels: "L1", vigor: "L1 L2", fortify: "T1 D1", luck: "L2", alms: "L1 L2", fish: "L1 L2", cook: "L1",
    invoke: "L1", farm: "L1 L2", brew: "D1", plunder: "L1", barter: "L1 L2", bard: "L1 L2", discover: "L1",
  },
  "unlocks-blue": {
    levels: "pet T1 T2 T3 T4 L1 L2",
    life: `${TOOLS3} D1 L1 L2`, spirit: `${TOOLS3} L1 L2`, strike: `${TOOLS3} L1 L2`, heft: `${TOOLS3} L1 L2`,
    sight: TOOLS3, draw: `${TOOLS3} L1`, focus: TOOLS3, surge: `${TOOLS3} L1`,
    dodge: `${TOOLS3} D1 L1 L2`, defend: `${TOOLS3} D1 L1 L2`, slay: `pet ${TOOLS3} L1 L2`,
    vigor: `${TOOLS3} L1 L2`, delve: `${TOOLS3} L1 L2`, fortify: `${TOOLS3} L1 L2`, luck: `${TOOLS3} L1 L2`,
    alms: `pet ${TOOLS3} L1 L2`, fish: `${TOOLS3} L1`, cook: `pet ${TOOLS3} D1 L1 L2`,
    mine: `${TOOLS3} L1 L2`, smith: `${TOOLS3} L1 L2`, forage: `${TOOLS3} L1`, craft: `${TOOLS3} D1 L1 L2`,
    invoke: `${TOOLS3} L1 L2`, imbue: `${TOOLS3} L1 L2`, farm: `${TOOLS3} L1 L2`, brew: `${TOOLS3} L1 L2`,
    plunder: `pet ${TOOLS3} L1 L2`, barter: `pet ${TOOLS3} L1`, bard: `shiny_pet ${TOOLS3} L1 L2`,
    discover: `${TOOLS3} L1 L2`,
  },
  // 15 rows: the Q1 row (none owned yet) sits between D2 and L1.
  [Q1_UPDATE.unlocks]: {
    levels: "pet T1 T2 T3 T4 L1 L2",
    life: `${TOOLS3} D1 L1 L2`, spirit: `${TOOLS3} L1 L2`, strike: `pet ${TOOLS3} T4 L1 L2`, heft: `${TOOLS3} T4 L1 L2`,
    sight: `${TOOLS3} T4`, draw: `${TOOLS3} L1`, focus: `${TOOLS3} T4 D1`, surge: `${TOOLS3} L1`,
    dodge: `${TOOLS3} D1 L1 L2`, defend: `${TOOLS3} D1 L1 L2`, slay: `pet ${TOOLS3} D2 L1 L2`,
    vigor: `${TOOLS3} L1 L2`, delve: `pet ${TOOLS3} D1 L1 L2`, fortify: `pet ${TOOLS3} L1 L2`, luck: `pet ${TOOLS3} T4 L1 L2`,
    alms: `pet ${TOOLS3} L1 L2`, fish: `${TOOLS3} T4 L1 L2`, cook: `pet ${TOOLS3} T4 D1 L1 L2`,
    mine: `${TOOLS3} T4 L1 L2`, smith: `${TOOLS3} T4 L1 L2`, forage: `${TOOLS3} T4 D1 L1`, craft: `${TOOLS3} T4 D1 D2 L1 L2`,
    invoke: `${TOOLS3} T4 L1 L2`, imbue: `${TOOLS3} T4 L1 L2`, farm: `${TOOLS3} D1 L1 L2`, brew: `pet ${TOOLS3} L1 L2`,
    plunder: `pet ${TOOLS3} L1 L2`, barter: `pet ${TOOLS3} L1`, bard: `shiny_pet ${TOOLS3} L1 L2`,
    discover: `${TOOLS3} L1 L2`,
  },
  // 1px frames drawn two pixels outside the fitted cell edge.
  "unlocks-thin": {
    levels: "L1 L2", strike: "D1", defend: "D1", vigor: "L1", fortify: "T1 D1 L1 L2", cook: "D1", mine: "D1",
    smith: "D1", forage: "L1", craft: "D1", invoke: "L1 L2", brew: "L1", bard: "pet D1 L1", discover: "L1 L2",
  },
};

test("tells a pre-Q1 grid from a Q1 one", { skip }, () => {
  setup();
  assert.ok(!readUnlocksPage(sample("unlocks-blue"), refs).rows.includes("Q1"));
  assert.equal(readUnlocksPage(sample(Q1_UPDATE.unlocks), refs).rows.length, 15);
});

for (const [name, want] of Object.entries(UNLOCKS_EXPECTED)) {
  test(`reads every owned cell on ${name}`, { skip }, () => {
    setup();
    const got = readUnlocksPage(sample(name), refs);
    assert.deepEqual(got.warnings, []);
    const actual = Object.fromEntries(ICON_IDS.map((id) => [id, [...(got.owned[id] ?? [])].sort()]));
    const expected = Object.fromEntries(ICON_IDS.map((id) => [id, (want[id] ?? "").split(" ").filter(Boolean).sort()]));
    assert.deepEqual(actual, expected);
  });
}

