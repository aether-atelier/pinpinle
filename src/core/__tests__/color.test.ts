import { describe, expect, it } from 'vitest';
import { deltaE2000, getContrastTextColor, hexToRgb, rgbToHex, rgbToLab } from '../color';

describe('color utilities', () => {
  it('converts hex <-> rgb accurately', () => {
    expect(hexToRgb('#FF0080')).toEqual({ r: 255, g: 0, b: 128 });
    expect(rgbToHex({ r: 255, g: 0, b: 128 })).toBe('#FF0080');
  });

  it('computes zero deltaE2000 for identical colors and small delta for close shades', () => {
    const red = rgbToLab({ r: 220, g: 30, b: 40 });
    const nearRed = rgbToLab({ r: 215, g: 35, b: 42 });
    const blue = rgbToLab({ r: 20, g: 70, b: 210 });

    expect(deltaE2000(red, red)).toBeCloseTo(0, 6);
    expect(deltaE2000(red, nearRed)).toBeLessThan(3);
    expect(deltaE2000(red, blue)).toBeGreaterThan(40);
  });

  it('selects accessible contrast text color', () => {
    expect(getContrastTextColor({ r: 255, g: 255, b: 255 })).toBe('#18181B');
    expect(getContrastTextColor({ r: 15, g: 15, b: 18 })).toBe('#FAFAFA');
  });
});
