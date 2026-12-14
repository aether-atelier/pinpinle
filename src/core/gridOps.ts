import { findNearestBeadColor } from './converter';
import { getColorMap, getPalette } from './palettes';
import type { BeadGrid, BrandId } from './types';

/**
 * 设置单个单元格颜色（不可变返回新网格）
 */
export function setCell(
  grid: BeadGrid,
  x: number,
  y: number,
  code: string | null
): BeadGrid {
  if (x < 0 || x >= grid.width || y < 0 || y >= grid.height) return grid;
  const idx = y * grid.width + x;
  if (grid.cells[idx] === code) return grid;

  const nextCells = grid.cells.slice();
  nextCells[idx] = code;
  return { ...grid, cells: nextCells };
}

/**
 * 油漆桶泛洪填充（支持将空区域填充为指定颜色，或将同色连通区域换色/擦除）
 */
export function floodFill(
  grid: BeadGrid,
  startX: number,
  startY: number,
  replacementCode: string | null
): BeadGrid {
  if (startX < 0 || startX >= grid.width || startY < 0 || startY >= grid.height) {
    return grid;
  }
  const startIdx = startY * grid.width + startX;
  const targetCode = grid.cells[startIdx];
  if (targetCode === replacementCode) return grid;

  const nextCells = grid.cells.slice();
  const visited = new Uint8Array(nextCells.length);
  const queue: number[] = [startIdx];
  visited[startIdx] = 1;

  let head = 0;
  while (head < queue.length) {
    const idx = queue[head++];
    nextCells[idx] = replacementCode;

    const x = idx % grid.width;
    const y = (idx - x) / grid.width;

    const neighbors: number[] = [];
    if (x > 0) neighbors.push(idx - 1);
    if (x < grid.width - 1) neighbors.push(idx + 1);
    if (y > 0) neighbors.push(idx - grid.width);
    if (y < grid.height - 1) neighbors.push(idx + grid.width);

    for (const next of neighbors) {
      if (visited[next]) continue;
      if (nextCells[next] === targetCode) {
        visited[next] = 1;
        queue.push(next);
      }
    }
  }

  return { ...grid, cells: nextCells };
}

/**
 * 全局替换某一种颜色为另一种颜色（或 null 擦除）
 */
export function replaceColor(
  grid: BeadGrid,
  fromCode: string,
  toCode: string | null
): BeadGrid {
  if (fromCode === toCode) return grid;
  let changed = false;
  const nextCells = grid.cells.map((c) => {
    if (c === fromCode) {
      changed = true;
      return toCode;
    }
    return c;
  });
  return changed ? { ...grid, cells: nextCells } : grid;
}

/**
 * 水平镜像翻转
 */
export function mirrorHorizontal(grid: BeadGrid): BeadGrid {
  const nextCells = new Array<string | null>(grid.cells.length);
  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      nextCells[y * grid.width + (grid.width - 1 - x)] = grid.cells[y * grid.width + x];
    }
  }
  return { ...grid, cells: nextCells };
}

/**
 * 顺时针旋转 90 度
 */
export function rotate90(grid: BeadGrid): BeadGrid {
  const newWidth = grid.height;
  const newHeight = grid.width;
  const nextCells = new Array<string | null>(grid.cells.length);

  for (let y = 0; y < grid.height; y++) {
    for (let x = 0; x < grid.width; x++) {
      const nx = grid.height - 1 - y;
      const ny = x;
      nextCells[ny * newWidth + nx] = grid.cells[y * grid.width + x];
    }
  }

  return {
    ...grid,
    width: newWidth,
    height: newHeight,
    cells: nextCells,
  };
}

/**
 * 跨品牌重映射：保留已精修的像素结构，将其转换到目标品牌最近色号
 */
export function remapGridBrand(grid: BeadGrid, targetBrand: BrandId): BeadGrid {
  if (grid.brandId === targetBrand) return grid;

  const sourceMap = getColorMap(grid.brandId);
  const targetPalette = getPalette(targetBrand);
  const codeCache = new Map<string, string>();

  const nextCells = grid.cells.map((code) => {
    if (!code) return null;
    const cached = codeCache.get(code);
    if (cached) return cached;

    const srcColor = sourceMap.get(code);
    if (!srcColor) return null;
    const nearest = findNearestBeadColor(srcColor.rgb, targetPalette.colors);
    codeCache.set(code, nearest.code);
    return nearest.code;
  });

  return {
    ...grid,
    brandId: targetBrand,
    cells: nextCells,
  };
}
