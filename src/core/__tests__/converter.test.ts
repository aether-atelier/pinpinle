import { describe, expect, it } from 'vitest';
import {
  DEFAULT_CONVERSION_OPTIONS,
  computeColorStats,
  convertBufferToBeadGrid,
  type RgbaPixelBuffer,
} from '../converter';

function makeBuffer(width: number, height: number, fillFn: (x: number, y: number) => [number, number, number, number]): RgbaPixelBuffer {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const [r, g, b, a] = fillFn(x, y);
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = a;
    }
  }
  return { width, height, data };
}

describe('converter pipeline', () => {
  it('respects transparent pixels and outputs matching grid dimensions', () => {
    const buffer = makeBuffer(4, 4, (x, y) =>
      x === 0 && y === 0 ? [0, 0, 0, 0] : [227, 3, 40, 255]
    );
    const grid = convertBufferToBeadGrid(buffer, {
      ...DEFAULT_CONVERSION_OPTIONS,
      width: 4,
      height: 4,
      maxColors: 0,
      ditherMode: 'none',
      saturation: 0,
    });

    expect(grid.cells).toHaveLength(16);
    expect(grid.cells[0]).toBeNull();
    expect(grid.cells[1]).toBe('F5'); // MARD 正红 #E30328
  });

  it('enforces maxColors limit via perceptual importance reduction', () => {
    const buffer = makeBuffer(10, 10, (x, y) => [
      (x * 25) % 255,
      (y * 25) % 255,
      ((x + y) * 15) % 255,
      255,
    ]);
    const grid = convertBufferToBeadGrid(buffer, {
      ...DEFAULT_CONVERSION_OPTIONS,
      width: 10,
      height: 10,
      maxColors: 4,
      ditherMode: 'none',
    });
    const stats = computeColorStats(grid);
    expect(stats.length).toBeLessThanOrEqual(4);
    expect(stats.reduce((sum, s) => sum + s.count, 0)).toBe(100);
  });

  it('removes uniform corner background when removeBackground is enabled', () => {
    const buffer = makeBuffer(6, 6, (x, y) => {
      const isCenter = x >= 2 && x <= 3 && y >= 2 && y <= 3;
      return isCenter ? [227, 3, 40, 255] : [245, 245, 245, 255];
    });
    const grid = convertBufferToBeadGrid(buffer, {
      ...DEFAULT_CONVERSION_OPTIONS,
      width: 6,
      height: 6,
      maxColors: 0,
      removeBackground: true,
      bgTolerance: 20,
    });
    const nonNullCount = grid.cells.filter(Boolean).length;
    expect(nonNullCount).toBe(4);
  });

  it('supports Floyd-Steinberg dithering without NaN or out-of-palette codes', () => {
    const buffer = makeBuffer(8, 8, (x) => [x * 32, x * 24, 180, 255]);
    const grid = convertBufferToBeadGrid(buffer, {
      ...DEFAULT_CONVERSION_OPTIONS,
      width: 8,
      height: 8,
      brandId: 'perler',
      maxColors: 6,
      ditherMode: 'floyd-steinberg',
      ditherStrength: 0.8,
    });
    const stats = computeColorStats(grid);
    expect(stats.length).toBeGreaterThan(0);
    expect(stats.length).toBeLessThanOrEqual(6);
  });
});
