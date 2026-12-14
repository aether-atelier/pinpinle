import { describe, expect, it } from 'vitest';
import { PALETTE_LIST, getColorMap } from '../palettes';

describe('brand palettes integrity', () => {
  it('contains 4 brands with unique codes and valid hex values', () => {
    expect(PALETTE_LIST).toHaveLength(4);

    for (const palette of PALETTE_LIST) {
      expect(palette.colors.length).toBeGreaterThan(50);
      const seenCodes = new Set<string>();
      const map = getColorMap(palette.id);

      for (const color of palette.colors) {
        expect(seenCodes.has(color.code)).toBe(false);
        seenCodes.add(color.code);
        expect(color.hex).toMatch(/^#[0-9A-F]{6}$/);
        expect(Number.isFinite(color.lab.l)).toBe(true);
        expect(map.get(color.code)).toBe(color);
      }
    }
  });
});
