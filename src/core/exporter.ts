import { jsPDF } from 'jspdf';
import { getContrastTextColor } from './color';
import { computeColorStats } from './converter';
import { getColorMap, getPalette } from './palettes';
import type { BeadGrid, ProjectFile } from './types';

export interface ExportPngOptions {
  showCodes: boolean;
  showCoords: boolean;
  showLegend: boolean;
  boardSize: number; // e.g. 29, 52, or 0
  title?: string;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * 在离屏 Canvas 上绘制一块高清图纸（支持子区域切片用于分板打印）
 */
function renderPatternCanvas(
  grid: BeadGrid,
  opts: {
    startX: number;
    startY: number;
    sliceW: number;
    sliceH: number;
    showCodes: boolean;
    showCoords: boolean;
    showLegend: boolean;
    boardSize: number;
    heading: string;
    subHeading: string;
  }
): HTMLCanvasElement {
  const {
    startX,
    startY,
    sliceW,
    sliceH,
    showCodes,
    showCoords,
    showLegend,
    boardSize,
    heading,
    subHeading,
  } = opts;

  const colorMap = getColorMap(grid.brandId);
  const stats = computeColorStats(grid);

  const cellSize = sliceW > 64 || sliceH > 64 ? 26 : 34;
  const padX = 48;
  const coordPad = showCoords ? 32 : 8;
  const headerH = 74;
  const gridPxW = sliceW * cellSize;
  const gridPxH = sliceH * cellSize;

  // 计算图例区域尺寸
  const minCanvasW = Math.max(820, padX * 2 + coordPad + gridPxW);
  const legendCols = Math.max(3, Math.floor((minCanvasW - padX * 2) / 185));
  const legendRows = showLegend ? Math.ceil(stats.length / legendCols) : 0;
  const legendH = showLegend ? 46 + legendRows * 38 + 20 : 28;

  const canvasW = minCanvasW;
  const canvasH = headerH + coordPad + gridPxH + legendH + 24;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  const ctx = canvas.getContext('2d')!;

  // 白底
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvasW, canvasH);

  // 顶栏标题
  ctx.fillStyle = '#18181B';
  ctx.font = 'bold 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(heading, padX, 20);

  ctx.fillStyle = '#71717A';
  ctx.font = '13px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(subHeading, padX, 49);

  const originX = Math.floor((canvasW - gridPxW - (showCoords ? coordPad : 0)) / 2) + (showCoords ? coordPad : 0);
  const originY = headerH + coordPad;

  // 绘制像素与色号
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let ly = 0; ly < sliceH; ly++) {
    const gy = startY + ly;
    for (let lx = 0; lx < sliceW; lx++) {
      const gx = startX + lx;
      const cx = originX + lx * cellSize;
      const cy = originY + ly * cellSize;

      const code = grid.cells[gy * grid.width + gx];
      if (!code) {
        ctx.fillStyle = (gx + gy) % 2 === 0 ? '#FAFAFA' : '#F4F4F5';
        ctx.fillRect(cx, cy, cellSize, cellSize);
        continue;
      }

      const bead = colorMap.get(code);
      if (!bead) continue;

      ctx.fillStyle = bead.hex;
      ctx.fillRect(cx, cy, cellSize, cellSize);

      if (showCodes) {
        ctx.fillStyle = getContrastTextColor(bead.rgb);
        const fontSize = code.length >= 4 ? Math.floor(cellSize * 0.27) : Math.floor(cellSize * 0.32);
        ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillText(code, cx + cellSize / 2, cy + cellSize / 2 + 0.5);
      }
    }
  }

  // 细网格线
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.14)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let lx = 0; lx <= sliceW; lx++) {
    const x = originX + lx * cellSize + 0.5;
    ctx.moveTo(x, originY);
    ctx.lineTo(x, originY + gridPxH);
  }
  for (let ly = 0; ly <= sliceH; ly++) {
    const y = originY + ly * cellSize + 0.5;
    ctx.moveTo(originX, y);
    ctx.lineTo(originX + gridPxW, y);
  }
  ctx.stroke();

  // 每 5 格或拼板边界粗参考线
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let lx = 0; lx <= sliceW; lx++) {
    const gx = startX + lx;
    if (gx % 5 === 0 || (boardSize > 0 && gx % boardSize === 0)) {
      const x = originX + lx * cellSize + 0.5;
      ctx.moveTo(x, originY);
      ctx.lineTo(x, originY + gridPxH);
    }
  }
  for (let ly = 0; ly <= sliceH; ly++) {
    const gy = startY + ly;
    if (gy % 5 === 0 || (boardSize > 0 && gy % boardSize === 0)) {
      const y = originY + ly * cellSize + 0.5;
      ctx.moveTo(originX, y);
      ctx.lineTo(originX + gridPxW, y);
    }
  }
  ctx.stroke();

  // 分板醒目蓝线
  if (boardSize > 0) {
    ctx.strokeStyle = '#2563EB';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let lx = 1; lx < sliceW; lx++) {
      if ((startX + lx) % boardSize === 0) {
        const x = originX + lx * cellSize;
        ctx.moveTo(x, originY);
        ctx.lineTo(x, originY + gridPxH);
      }
    }
    for (let ly = 1; ly < sliceH; ly++) {
      if ((startY + ly) % boardSize === 0) {
        const y = originY + ly * cellSize;
        ctx.moveTo(originX, y);
        ctx.lineTo(originX + gridPxW, y);
      }
    }
    ctx.stroke();
  }

  // 外框线
  ctx.strokeStyle = '#18181B';
  ctx.lineWidth = 2;
  ctx.strokeRect(originX, originY, gridPxW, gridPxH);

  // 行列坐标标尺
  if (showCoords) {
    ctx.fillStyle = '#52525B';
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    for (let lx = 0; lx < sliceW; lx++) {
      ctx.fillText(String(startX + lx + 1), originX + lx * cellSize + cellSize / 2, originY - 6);
    }
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let ly = 0; ly < sliceH; ly++) {
      ctx.fillText(String(startY + ly + 1), originX - 8, originY + ly * cellSize + cellSize / 2);
    }
  }

  // 底部配料清单
  if (showLegend && stats.length > 0) {
    const legendTop = originY + gridPxH + 26;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#18181B';
    ctx.font = 'bold 14px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`色号清单（共 ${stats.length} 色）`, padX, legendTop);

    const colWidth = (canvasW - padX * 2) / legendCols;
    const itemTop = legendTop + 28;
    stats.forEach((stat, idx) => {
      const col = idx % legendCols;
      const row = Math.floor(idx / legendCols);
      const ix = padX + col * colWidth;
      const iy = itemTop + row * 38;

      ctx.fillStyle = stat.color.hex;
      ctx.fillRect(ix, iy, 24, 24);
      ctx.strokeStyle = '#D4D4D8';
      ctx.lineWidth = 1;
      ctx.strokeRect(ix, iy, 24, 24);

      ctx.fillStyle = '#18181B';
      ctx.font = 'bold 12px ui-monospace, monospace';
      ctx.fillText(stat.color.code, ix + 32, iy + 1);

      ctx.fillStyle = '#52525B';
      ctx.font = '11px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`${stat.color.name} · ${stat.count}颗`, ix + 32, iy + 15);
    });
  }

  return canvas;
}

export async function exportPatternPng(
  grid: BeadGrid,
  options: ExportPngOptions
): Promise<void> {
  const palette = getPalette(grid.brandId);
  const totalBeads = grid.cells.filter(Boolean).length;
  const stats = computeColorStats(grid);

  const canvas = renderPatternCanvas(grid, {
    startX: 0,
    startY: 0,
    sliceW: grid.width,
    sliceH: grid.height,
    showCodes: options.showCodes,
    showCoords: options.showCoords,
    showLegend: options.showLegend,
    boardSize: options.boardSize,
    heading: options.title || 'BeadCraft 拼豆图纸',
    subHeading: `${palette.shortName} · ${grid.width} × ${grid.height} · ${totalBeads} 颗 · ${stats.length} 色`,
  });

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('PNG 导出失败');
  triggerDownload(blob, `beadcraft-${palette.id}-${grid.width}x${grid.height}.png`);
}

export function exportPatternPdf(
  grid: BeadGrid,
  options: ExportPngOptions
): void {
  const palette = getPalette(grid.brandId);
  const totalBeads = grid.cells.filter(Boolean).length;
  const stats = computeColorStats(grid);

  const doc = new jsPDF({
    orientation: grid.width >= grid.height ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const addCanvasPage = (canvas: HTMLCanvasElement, isFirst: boolean) => {
    if (!isFirst) {
      doc.addPage('a4', canvas.width >= canvas.height ? 'landscape' : 'portrait');
    }
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 10;
    const availW = pageW - margin * 2;
    const availH = pageH - margin * 2;
    const ratio = Math.min(availW / canvas.width, availH / canvas.height);
    const drawW = canvas.width * ratio;
    const drawH = canvas.height * ratio;
    const x = (pageW - drawW) / 2;
    const y = (pageH - drawH) / 2;
    doc.addImage(canvas.toDataURL('image/png'), 'PNG', x, y, drawW, drawH);
  };

  // 第 1 页：完整总览 + BOM 清单
  const overviewCanvas = renderPatternCanvas(grid, {
    startX: 0,
    startY: 0,
    sliceW: grid.width,
    sliceH: grid.height,
    showCodes: options.showCodes,
    showCoords: options.showCoords,
    showLegend: true,
    boardSize: options.boardSize,
    heading: options.title || 'BeadCraft 拼豆图纸 · 总览',
    subHeading: `${palette.shortName} · ${grid.width} × ${grid.height} · ${totalBeads} 颗 · ${stats.length} 色`,
  });
  addCanvasPage(overviewCanvas, true);

  // 若尺寸超过单板规格，自动追加分板打印页
  const board = options.boardSize;
  if (board > 0 && (grid.width > board || grid.height > board)) {
    const cols = Math.ceil(grid.width / board);
    const rows = Math.ceil(grid.height / board);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const startX = c * board;
        const startY = r * board;
        const sliceW = Math.min(board, grid.width - startX);
        const sliceH = Math.min(board, grid.height - startY);
        const sliceCanvas = renderPatternCanvas(grid, {
          startX,
          startY,
          sliceW,
          sliceH,
          showCodes: true,
          showCoords: true,
          showLegend: false,
          boardSize: 0,
          heading: `分板图纸 (${r + 1}-${c + 1})`,
          subHeading: `第 ${r + 1} 行第 ${c + 1} 块 · 坐标 X[${startX + 1}-${startX + sliceW}] Y[${startY + 1}-${startY + sliceH}]`,
        });
        addCanvasPage(sliceCanvas, false);
      }
    }
  }

  doc.save(`beadcraft-${palette.id}-${grid.width}x${grid.height}.pdf`);
}

export function buildBomCsvContent(grid: BeadGrid): string {
  const stats = computeColorStats(grid);
  const total = stats.reduce((acc, s) => acc + s.count, 0);
  const lines = ['色号,名称,HEX,数量,占比'];
  for (const s of stats) {
    const pct = total > 0 ? ((s.count / total) * 100).toFixed(1) + '%' : '0%';
    lines.push(`${s.color.code},"${s.color.name}",${s.color.hex},${s.count},${pct}`);
  }
  lines.push(`合计,,,${total},100%`);
  return '\uFEFF' + lines.join('\r\n');
}

export function exportBomCsv(grid: BeadGrid): void {
  const content = buildBomCsvContent(grid);
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, `beadcraft-bom-${grid.brandId}-${grid.width}x${grid.height}.csv`);
}

export function serializeProjectJson(
  grid: BeadGrid,
  boardSize: number,
  completedIndices: ReadonlySet<number>,
  title = '我的拼豆图纸'
): string {
  const payload: ProjectFile = {
    version: 1,
    app: 'BeadCraft',
    title,
    createdAt: new Date().toISOString(),
    boardSize,
    grid,
    completedIndices: Array.from(completedIndices),
  };
  return JSON.stringify(payload, null, 2);
}

export function exportProjectJson(
  grid: BeadGrid,
  boardSize: number,
  completedIndices: ReadonlySet<number>
): void {
  const json = serializeProjectJson(grid, boardSize, completedIndices);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8;' });
  triggerDownload(blob, `beadcraft-project-${grid.brandId}-${grid.width}x${grid.height}.json`);
}

export function parseProjectJson(raw: string): ProjectFile {
  const parsed = JSON.parse(raw) as Partial<ProjectFile>;
  if (
    parsed.app !== 'BeadCraft' ||
    parsed.version !== 1 ||
    !parsed.grid ||
    typeof parsed.grid.width !== 'number' ||
    typeof parsed.grid.height !== 'number' ||
    !Array.isArray(parsed.grid.cells) ||
    parsed.grid.cells.length !== parsed.grid.width * parsed.grid.height
  ) {
    throw new Error('无效的 BeadCraft 工程文件');
  }
  return parsed as ProjectFile;
}
