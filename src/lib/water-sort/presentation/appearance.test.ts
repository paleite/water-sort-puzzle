import assert from "node:assert/strict";
import { test } from "node:test";

import { COLOR_IDS } from "../domain/colors";
import { DEFAULT_APPEARANCE, readAppearance } from "./appearance";
import { DEFAULT_GAME_BACKGROUND_ID, GAME_BACKGROUNDS } from "./backgrounds";
import { LIQUID_PATTERN_IDS } from "./liquid-patterns";
import { DEFAULT_LIQUID_PALETTE_ID, LIQUID_COLORS, LIQUID_PALETTES, getLiquidPalette } from "./palette";
import { CLASSIC_VIAL_SKIN, DEFAULT_VIAL_SKIN } from "./vial-skins";

test("all twelve liquid colors retain unique patterns", () => {
  const assignedPatterns = COLOR_IDS.map((colorId) => LIQUID_PATTERN_IDS[colorId]);
  assert.deepEqual(
    [...assignedPatterns].sort((first, second) => first - second),
    Array.from({length: COLOR_IDS.length}, (_, index) => index),
  );
});

test("remaining palettes give every playable color a distinct pigment", () => {
  for (const palette of LIQUID_PALETTES) {
    assert.equal(palette.values.length, COLOR_IDS.length);
    assert.equal(new Set(palette.values).size, COLOR_IDS.length);
    for (const color of palette.values) assert.match(color, /^#[0-9a-fA-F]{6}$/);
  }
  assert.ok(!LIQUID_PALETTES.some(({id}) => String(id) === "mad_alchemist"));
  assert.ok(!GAME_BACKGROUNDS.some(({id}) => String(id) === "arcane"));
});

test("Classic geometry and the current defaults are retained", () => {
  assert.equal(DEFAULT_VIAL_SKIN, CLASSIC_VIAL_SKIN);
  assert.equal(DEFAULT_VIAL_SKIN.id, "classic");
  assert.deepEqual(DEFAULT_VIAL_SKIN.viewBox, {width: 100, height: 272});
  assert.deepEqual(DEFAULT_VIAL_SKIN.mouth, {left: {x: 12, y: 18}, right: {x: 88, y: 18}});
  assert.equal(DEFAULT_LIQUID_PALETTE_ID, "reoptimized_cue_balanced");
  assert.equal(DEFAULT_GAME_BACKGROUND_ID, "midnight");
  assert.deepEqual(COLOR_IDS.map((color) => LIQUID_COLORS[color]), [...getLiquidPalette(DEFAULT_LIQUID_PALETTE_ID).values]);
});

test("retired appearance preferences fall back to defaults and are cleared", () => {
  for (const skinId of ["mad-alchemist", "compact-alchemist", "classic"]) {
    const values = new Map([
      ["water-sort-palette", "mad_alchemist"],
      ["water-sort-background", "arcane"],
      ["water-sort-vial-skin", skinId],
    ]);
    const storage = {
      getItem: (key: string) => values.get(key) ?? null,
      removeItem: (key: string) => { values.delete(key); },
    };
    assert.deepEqual(readAppearance(storage), DEFAULT_APPEARANCE);
    assert.equal(values.size, 0);
    assert.deepEqual(readAppearance(storage), DEFAULT_APPEARANCE);
  }
});

test("unrelated preferences remain intact, including when storage is read-only", () => {
  const values = new Map([
    ["water-sort-palette", "boundary_aware"],
    ["water-sort-background", "deep_teal"],
    ["water-sort-vial-skin", "compact-alchemist"],
  ]);
  const expected = {paletteId: "boundary_aware", backgroundId: "deep_teal"};
  assert.deepEqual(readAppearance({
    getItem: (key) => values.get(key) ?? null,
    removeItem: () => { throw new Error("Read-only storage"); },
  }), expected);
  assert.deepEqual(readAppearance({
    getItem: (key) => values.get(key) ?? null,
    removeItem: (key) => { values.delete(key); },
  }), expected);
  assert.equal(values.size, 2);
});
