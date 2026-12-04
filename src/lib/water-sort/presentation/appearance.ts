import {
  BACKGROUND_STORAGE_KEY,
  DEFAULT_GAME_BACKGROUND_ID,
  isGameBackgroundId,
  type GameBackgroundId,
} from "./backgrounds";
import {
  DEFAULT_LIQUID_PALETTE_ID,
  isLiquidPaletteId,
  PALETTE_STORAGE_KEY,
  type LiquidPaletteId,
} from "./palette";

export interface Appearance {
  paletteId: LiquidPaletteId;
  backgroundId: GameBackgroundId;
}

export const DEFAULT_APPEARANCE: Appearance = {
  paletteId: DEFAULT_LIQUID_PALETTE_ID,
  backgroundId: DEFAULT_GAME_BACKGROUND_ID,
};

type AppearanceStorage = Pick<Storage, "getItem" | "removeItem">;

export function readAppearance(storage: AppearanceStorage): Appearance {
  const paletteId = storage.getItem(PALETTE_STORAGE_KEY);
  const backgroundId = storage.getItem(BACKGROUND_STORAGE_KEY);

  // Retired appearance options must not survive as stored preferences.
  try {
    storage.removeItem("water-sort-vial-skin");
    storage.removeItem("water-sort-appearance:classic-defaults");
    if (paletteId !== null && !isLiquidPaletteId(paletteId)) storage.removeItem(PALETTE_STORAGE_KEY);
    if (backgroundId !== null && !isGameBackgroundId(backgroundId)) storage.removeItem(BACKGROUND_STORAGE_KEY);
  } catch {
    // Reading appearance must not depend on writable storage.
  }

  return {
    paletteId: isLiquidPaletteId(paletteId) ? paletteId : DEFAULT_APPEARANCE.paletteId,
    backgroundId: isGameBackgroundId(backgroundId) ? backgroundId : DEFAULT_APPEARANCE.backgroundId,
  };
}

export function loadAppearance(): Appearance {
  try {
    return readAppearance(window.localStorage);
  } catch {
    return DEFAULT_APPEARANCE;
  }
}
