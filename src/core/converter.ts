import { clampByte, deltaE2000, rgbDistanceSq, rgbToLab } from './color';
import { getColorMap, getPalette } from './palettes';
import type {
  BeadColor,
  BeadGrid,
  BrandId,
  ColorStat,
  ConversionOptions,
  RgbColor,
} from './types';

export interface RgbaPixelBuffer {
  width: number;
  height: number;
  /** RGBA 扁平 Uint8ClampedArray，长度 width * height * 4 */
  data: Uint8ClampedArray;
}

export const DEFAULT_CONVERSION_OPTIONS: ConversionOptions = {
  width: 36,
  height: 36,
  brandId: 'mard',
  maxColors: 18,
  ditherMode: 'none',
  ditherStrength: 0.65,
  samplingMode: 'area',
  brightness: 0,
  contrast: 0,
  saturation: 8,
  removeBackground: false,
  bgTolerance: 24,
};

/**
 * 在浏览器端将图片缩放采样到目标拼豆网格尺寸
 */
export function sampleImageToBuffer(
  source: CanvasImageSource & { naturalWidth?: number; naturalHeight?: number; width: number; height: number },
  targetWidth: number,
  targetHeight: number,
  samplingMode: 'area' | 'nearest'
): RgbaPixelBuffer {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('无法创建 Canvas 2D 上下文');
  }

  ctx.clearRect(0, 0, targetWidth, targetHeight);
  if (samplingMode === 'nearest') {
    ctx.imageSmoothingEnabled = false;
  } else {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }
  ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
  const imgData = ctx.getImageData(0, 0, targetWidth, targetHeight);
  return {
    width: targetWidth,
    height: targetHeight,
    data: imgData.data,
  };
}

/**
 * 应用亮度、对比度、饱和度调节
 */
function adjustPixel(
  r: number,
  g: number,
  b: number,
  brightness: number,
  contrast: number,
  saturation: number
): RgbColor {
  // 亮度 (-50..50 -> -100..100)
  const bOffset = brightness * 2;
  let nr = r + bOffset;
  let ng = g + bOffset;
  let nb = b + bOffset;

  // 对比度
  if (contrast !== 0) {
    const c = contrast * 2.55;
    const factor = (259 * (c + 255)) / (255 * (259 - c));
    nr = factor * (nr - 128) + 128;
    ng = factor * (ng - 128) + 128;
    nb = factor * (nb - 128) + 128;
  }

  // 饱和度
  if (saturation !== 0) {
    const satFactor = 1 + saturation / 50;
    const lum = 0.299 * nr + 0.587 * ng + 0.114 * nb;
    nr = lum + (nr - lum) * satFactor;
    ng = lum + (ng - lum) * satFactor;
    nb = lum + (nb - lum) * satFactor;
  }

  return {
    r: clampByte(nr),
    g: clampByte(ng),
    b: clampByte(nb),
  };
}

/**
 * 基于四角种子点的智能泛洪去背（返回布尔掩码，true 表示透明背景）
 */
function detectBackgroundMask(
  pixels: (RgbColor | null)[],
  width: number,
  height: number,
  tolerance: number
): boolean[] {
  const total = width * height;
  const mask = new Array<boolean>(total).fill(false);
  if (total === 0) return mask;

  const corners = [
    0,
    width - 1,
    (height - 1) * width,
    height * width - 1,
  ];
  const tolSq = tolerance * tolerance * 3;
  const visited = new Uint8Array(total);
  const queue: number[] = [];

  for (const idx of corners) {
    if (visited[idx]) continue;
    const seed = pixels[idx];
    if (!seed) {
      mask[idx] = true;
      visited[idx] = 1;
      continue;
    }

    visited[idx] = 1;
    mask[idx] = true;
    queue.push(idx);

    let head = 0;
    while (head < queue.length) {
      const curr = queue[head++];
      const x = curr % width;
      const y = (curr - x) / width;

      const neighbors: number[] = [];
      if (x > 0) neighbors.push(curr - 1);
      if (x < width - 1) neighbors.push(curr + 1);
      if (y > 0) neighbors.push(curr - width);
      if (y < height - 1) neighbors.push(curr + width);

      for (const next of neighbors) {
        if (visited[next]) continue;
        const p = pixels[next];
        if (!p) {
          visited[next] = 1;
          mask[next] = true;
          queue.push(next);
          continue;
        }
        if (rgbDistanceSq(seed, p) <= tolSq) {
          visited[next] = 1;
          mask[next] = true;
          queue.push(next);
        }
      }
    }
  }

  return mask;
}

/**
 * 使用 CIELAB DE2000 寻找最近拼豆色
 */
export function findNearestBeadColor(rgb: RgbColor, candidates: BeadColor[]): BeadColor {
  const lab = rgbToLab(rgb);
  let best = candidates[0];
  let bestDist = Infinity;

  for (let i = 0; i < candidates.length; i++) {
    const candidate = candidates[i];
    const dist = deltaE2000(lab, candidate.lab);
    if (dist < bestDist) {
      bestDist = dist;
      best = candidate;
    }
  }
  return best;
}

/**
 * 迭代最小感知代价限色合并：优先合并使用频次少且与另一已选色视觉最接近的色号，
 * 保护占比小但高对比度的关键特征（如眼睛黑点/亮高光）。
 */
function reducePaletteByImportance(
  rawCodes: (string | null)[],
  brandId: BrandId,
  maxColors: number
): BeadColor[] {
  const colorMap = getColorMap(brandId);
  const counts = new Map<string, number>();

  for (const code of rawCodes) {
    if (!code) continue;
    counts.set(code, (counts.get(code) ?? 0) + 1);
  }

  if (maxColors <= 0 || counts.size <= maxColors) {
    const list: BeadColor[] = [];
    for (const code of counts.keys()) {
      const c = colorMap.get(code);
      if (c) list.push(c);
    }
    return list;
  }

  const active = new Map<string, { color: BeadColor; count: number }>();
  for (const [code, count] of counts.entries()) {
    const color = colorMap.get(code);
    if (color) active.set(code, { color, count });
  }

  while (active.size > maxColors) {
    let victimCode: string | null = null;
    let targetCode: string | null = null;
    let lowestCost = Infinity;

    const entries = Array.from(active.values());
    for (let i = 0; i < entries.length; i++) {
      const a = entries[i];
      let nearestDelta = Infinity;
      let nearestCode: string | null = null;

      for (let j = 0; j < entries.length; j++) {
        if (i === j) continue;
        const b = entries[j];
        const d = deltaE2000(a.color.lab, b.color.lab);
        if (d < nearestDelta) {
          nearestDelta = d;
          nearestCode = b.color.code;
        }
      }

      if (nearestCode) {
        // 感知损失代价 = 颗粒数量 * 最小色差
        const cost = a.count * nearestDelta;
        if (cost < lowestCost) {
          lowestCost = cost;
          victimCode = a.color.code;
          targetCode = nearestCode;
        }
      }
    }

    if (!victimCode || !targetCode) break;
    const victim = active.get(victimCode)!;
    const target = active.get(targetCode)!;
    target.count += victim.count;
    active.delete(victimCode);
  }

  return Array.from(active.values()).map((e) => e.color);
}

function applyDither(
  pixels: (RgbColor | null)[],
  width: number,
  height: number,
  paletteColors: BeadColor[],
  mode: 'floyd-steinberg' | 'atkinson',
  strength: number
): (string | null)[] {
  const workR = new Float32Array(width * height);
  const workG = new Float32Array(width * height);
  const workB = new Float32Array(width * height);
  const alphaMask = new Uint8Array(width * height);

  for (let i = 0; i < pixels.length; i++) {
    const p = pixels[i];
    if (p) {
      alphaMask[i] = 1;
      workR[i] = p.r;
      workG[i] = p.g;
      workB[i] = p.b;
    }
  }

  const out: (string | null)[] = new Array(width * height).fill(null);

  const distribute = (nx: number, ny: number, weight: number, errR: number, errG: number, errB: number) => {
    if (nx < 0 || nx >= width || ny < 0 || ny >= height) return;
    const nIdx = ny * width + nx;
    if (!alphaMask[nIdx]) return;
    workR[nIdx] += errR * weight;
    workG[nIdx] += errG * weight;
    workB[nIdx] += errB * weight;
  };

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      if (!alphaMask[idx]) continue;

      const cur: RgbColor = {
        r: clampByte(workR[idx]),
        g: clampByte(workG[idx]),
        b: clampByte(workB[idx]),
      };
      const matched = findNearestBeadColor(cur, paletteColors);
      out[idx] = matched.code;

      const errR = (cur.r - matched.rgb.r) * strength;
      const errG = (cur.g - matched.rgb.g) * strength;
      const errB = (cur.b - matched.rgb.b) * strength;

      if (mode === 'floyd-steinberg') {
        distribute(x + 1, y, 7 / 16, errR, errG, errB);
        distribute(x - 1, y + 1, 3 / 16, errR, errG, errB);
        distribute(x, y + 1, 5 / 16, errR, errG, errB);
        distribute(x + 1, y + 1, 1 / 16, errR, errG, errB);
      } else {
        // Atkinson 抖动，保留高光细节，扩散 6/8 误差
        const w = 1 / 8;
        distribute(x + 1, y, w, errR, errG, errB);
        distribute(x + 2, y, w, errR, errG, errB);
        distribute(x - 1, y + 1, w, errR, errG, errB);
        distribute(x, y + 1, w, errR, errG, errB);
        distribute(x + 1, y + 1, w, errR, errG, errB);
        distribute(x, y + 2, w, errR, errG, errB);
      }
    }
  }

  return out;
}

/**
 * 纯函数核心转换管线：将 RGBA 像素缓冲区转换为拼豆网格
 */
export function convertBufferToBeadGrid(
  buffer: RgbaPixelBuffer,
  options: ConversionOptions
): BeadGrid {
  const { width, height, data } = buffer;
  const palette = getPalette(options.brandId);
  const total = width * height;
  const adjustedPixels: (RgbColor | null)[] = new Array(total).fill(null);

  for (let i = 0; i < total; i++) {
    const offset = i * 4;
    const alpha = data[offset + 3];
    if (alpha < 128) {
      adjustedPixels[i] = null;
      continue;
    }
    adjustedPixels[i] = adjustPixel(
      data[offset],
      data[offset + 1],
      data[offset + 2],
      options.brightness,
      options.contrast,
      options.saturation
    );
  }

  if (options.removeBackground) {
    const bgMask = detectBackgroundMask(adjustedPixels, width, height, options.bgTolerance);
    for (let i = 0; i < total; i++) {
      if (bgMask[i]) adjustedPixels[i] = null;
    }
  }

  // 第一阶段：全色卡初始匹配
  const initialCells: (string | null)[] = adjustedPixels.map((p) =>
    p ? findNearestBeadColor(p, palette.colors).code : null
  );

  // 第二阶段：若启用限色，则缩减到限定色板
  const activeColors =
    options.maxColors > 0
      ? reducePaletteByImportance(initialCells, options.brandId, options.maxColors)
      : palette.colors;

  const effectiveColors = activeColors.length > 0 ? activeColors : palette.colors;

  let finalCells: (string | null)[];
  if (options.ditherMode !== 'none' && options.ditherStrength > 0) {
    finalCells = applyDither(
      adjustedPixels,
      width,
      height,
      effectiveColors,
      options.ditherMode,
      options.ditherStrength
    );
  } else if (options.maxColors > 0) {
    finalCells = adjustedPixels.map((p) =>
      p ? findNearestBeadColor(p, effectiveColors).code : null
    );
  } else {
    finalCells = initialCells;
  }

  return {
    width,
    height,
    brandId: options.brandId,
    cells: finalCells,
  };
}

/**
 * 统计网格中每个色号的使用数量与拼豆完成进度
 */
export function computeColorStats(
  grid: BeadGrid,
  completedIndices?: ReadonlySet<number>
): ColorStat[] {
  const colorMap = getColorMap(grid.brandId);
  const counts = new Map<string, { count: number; completed: number }>();

  for (let i = 0; i < grid.cells.length; i++) {
    const code = grid.cells[i];
    if (!code) continue;
    let entry = counts.get(code);
    if (!entry) {
      entry = { count: 0, completed: 0 };
      counts.set(code, entry);
    }
    entry.count += 1;
    if (completedIndices?.has(i)) {
      entry.completed += 1;
    }
  }

  const stats: ColorStat[] = [];
  for (const [code, { count, completed }] of counts.entries()) {
    const color = colorMap.get(code);
    if (color) {
      stats.push({ color, count, completedCount: completed });
    }
  }

  stats.sort((a, b) => b.count - a.count || a.color.code.localeCompare(b.color.code));
  return stats;
}
