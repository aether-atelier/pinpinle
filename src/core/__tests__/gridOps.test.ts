import { describe, expect, it } from 'vitest';
import { buildBomCsvContent, parseProjectJson, serializeProjectJson } from '../exporter';
import {
  floodFill,
  mirrorHorizontal,
  remapGridBrand,
  replaceColor,
  rotate90,
  setCell,
} from '../gridOps';
import type { BeadGrid } from '../types';

const sampleGrid: BeadGrid = {
  width: 3,
  height: 2,
  brandId: 'mard',
  cells: ['F5', 'F5', 'H2', 'F5', 'C5', 'H2'],
};

describe('grid operations and serialization', () => {
  it('sets cell immutably', () => {
    const next = setCell(sampleGrid, 1, 1, 'H7');
    expect(next.cells[4]).toBe('H7');
    expect(sampleGrid.cells[4]).toBe('C5');
  });

  it('flood fills connected region only', () => {
    const next = floodFill(sampleGrid, 0, 0, 'A5');
    expect(next.cells).toEqual(['A5', 'A5', 'H2', 'A5', 'C5', 'H2']);
  });

  it('replaces color globally', () => {
    const next = replaceColor(sampleGrid, 'H2', 'H7');
    expect(next.cells).toEqual(['F5', 'F5', 'H7', 'F5', 'C5', 'H7']);
  });

  it('mirrors horizontally and rotates 90 degrees clockwise', () => {
    const mirrored = mirrorHorizontal(sampleGrid);
    expect(mirrored.cells).toEqual(['H2', 'F5', 'F5', 'H2', 'C5', 'F5']);

    const rotated = rotate90(sampleGrid);
    expect(rotated.width).toBe(2);
    expect(rotated.height).toBe(3);
    expect(rotated.cells).toEqual(['F5', 'F5', 'C5', 'F5', 'H2', 'H2']);
  });

  it('remaps grid across brands while preserving structure', () => {
    const remapped = remapGridBrand(sampleGrid, 'perler');
    expect(remapped.brandId).toBe('perler');
    expect(remapped.cells.every((c) => c !== null && c.startsWith('P'))).toBe(true);
  });

  it('serializes BOM CSV and project JSON safely', () => {
    const csv = buildBomCsvContent(sampleGrid);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain('F5');
    expect(csv).toContain('合计,,,6,100%');

    const completed = new Set<number>([0, 4]);
    const json = serializeProjectJson(sampleGrid, 29, completed, '测试项目');
    const parsed = parseProjectJson(json);
    expect(parsed.grid).toEqual(sampleGrid);
    expect(parsed.completedIndices).toEqual([0, 4]);
  });
});
