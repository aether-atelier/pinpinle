import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent as ReactWheelEvent,
} from 'react';
import {
  ArrowsOutSimple,
  Eraser,
  Eyedropper,
  Hand,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  PaintBucket,
  PencilSimple,
} from '@phosphor-icons/react';
import { getContrastTextColor } from '../core/color';
import { getColorMap } from '../core/palettes';
import type { AppMode, BeadGrid, BeadStyle, ToolId } from '../core/types';

interface BeadCanvasProps {
  grid: BeadGrid;
  mode: AppMode;
  tool: ToolId;
  onToolChange: (tool: ToolId) => void;
  activeColorCode: string | null;
  beadStyle: BeadStyle;
  showCodes: boolean;
  showBoardGrid: boolean;
  boardSize: number;
  highlightedColorCode: string | null;
  completedIndices: ReadonlySet<number>;
  guideRow: number | null;
  isShowingOriginal: boolean;
  sourcePreviewUrl: string | null;
  darkMode: boolean;
  onBeginStroke: () => void;
  onPaintCell: (x: number, y: number) => void;
  onEndStroke: () => void;
  onBucketFill: (x: number, y: number) => void;
  onPickColor: (x: number, y: number) => void;
  onToggleCellComplete: (x: number, y: number) => void;
}

interface HoverInfo {
  x: number;
  y: number;
  code: string | null;
  name: string | null;
  hex: string | null;
}

export function BeadCanvas({
  grid,
  mode,
  tool,
  onToolChange,
  activeColorCode,
  beadStyle,
  showCodes,
  showBoardGrid,
  boardSize,
  highlightedColorCode,
  completedIndices,
  guideRow,
  isShowingOriginal,
  sourcePreviewUrl,
  darkMode,
  onBeginStroke,
  onPaintCell,
  onEndStroke,
  onBucketFill,
  onPickColor,
  onToggleCellComplete,
}: BeadCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [viewport, setViewport] = useState({ width: 800, height: 600 });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [spacePressed, setSpacePressed] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<HoverInfo | null>(null);

  const dragStateRef = useRef<{
    type: 'none' | 'pan' | 'paint' | 'assist';
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    lastCellKey: string;
  }>({
    type: 'none',
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    lastCellKey: '',
  });

  const colorMap = useMemo(() => getColorMap(grid.brandId), [grid.brandId]);

  // 监听容器尺寸
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 0 && rect.height > 0) {
        setViewport({ width: rect.width, height: rect.height });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // 计算基础单元尺寸以居中适配视图（为底部工具栏和坐标留出充足空间）
  const baseCellSize = useMemo(() => {
    const padX = 76;
    const padY = mode === 'edit' ? 124 : 84;
    const availW = Math.max(120, viewport.width - padX);
    const availH = Math.max(120, viewport.height - padY);
    return Math.max(4, Math.min(availW / grid.width, availH / grid.height));
  }, [viewport.width, viewport.height, grid.width, grid.height, mode]);

  const cellSize = baseCellSize * zoom;
  const gridPxW = grid.width * cellSize;
  const gridPxH = grid.height * cellSize;
  const originX = (viewport.width - gridPxW) / 2 + pan.x;
  const verticalShift = mode === 'edit' ? -18 : 0;
  const originY = (viewport.height - gridPxH) / 2 + verticalShift + pan.y;

  const fitToScreen = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  // 当网格宽高明显变化时自动回中
  useEffect(() => {
    fitToScreen();
  }, [grid.width, grid.height, fitToScreen]);

  // Space 键临时抓手平移
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement)) {
        e.preventDefault();
        setSpacePressed(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setSpacePressed(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // 绘制 Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const dpr = window.devicePixelRatio || 1;
    const targetW = Math.floor(viewport.width * dpr);
    const targetH = Math.floor(viewport.height * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, viewport.width, viewport.height);

    // 图纸白底阴影板
    ctx.save();
    ctx.shadowColor = darkMode ? 'rgba(0,0,0,0.45)' : 'rgba(24,24,27,0.10)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 6;
    ctx.fillStyle = darkMode ? '#18181B' : '#FFFFFF';
    ctx.fillRect(originX, originY, gridPxW, gridPxH);
    ctx.restore();

    // 透明格子棋盘底纹（仅在空白或有透明像素时可见）
    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const cx = originX + x * cellSize;
        const cy = originY + y * cellSize;
        if (cx + cellSize < 0 || cx > viewport.width || cy + cellSize < 0 || cy > viewport.height) {
          continue;
        }
        const code = grid.cells[y * grid.width + x];
        if (!code) {
          ctx.fillStyle =
            (x + y) % 2 === 0
              ? darkMode
                ? '#1F1F23'
                : '#FAFAFA'
              : darkMode
                ? '#27272A'
                : '#F1F1F3';
          ctx.fillRect(cx, cy, cellSize, cellSize);
        }
      }
    }

    // 绘制每颗拼豆
    const drawCodes = showCodes && cellSize >= 18;
    const radius = cellSize * 0.44;
    const holeRadius = cellSize * 0.125;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let y = 0; y < grid.height; y++) {
      for (let x = 0; x < grid.width; x++) {
        const cx = originX + x * cellSize;
        const cy = originY + y * cellSize;
        if (cx + cellSize < 0 || cx > viewport.width || cy + cellSize < 0 || cy > viewport.height) {
          continue;
        }

        const idx = y * grid.width + x;
        const code = grid.cells[idx];
        if (!code) continue;

        const bead = colorMap.get(code);
        if (!bead) continue;

        const isCompleted = mode === 'assist' && completedIndices.has(idx);
        const isDimmedByHighlight =
          highlightedColorCode !== null && highlightedColorCode !== code;
        const isDimmedByRow =
          mode === 'assist' && guideRow !== null && guideRow !== y;

        let alpha = 1;
        if (isDimmedByHighlight || isDimmedByRow) alpha = 0.22;
        if (isCompleted) alpha = Math.min(alpha, 0.35);

        ctx.globalAlpha = alpha;

        if (beadStyle === 'circle' && cellSize >= 8) {
          const centerX = cx + cellSize / 2;
          const centerY = cy + cellSize / 2;

          ctx.fillStyle = bead.hex;
          ctx.beginPath();
          ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
          ctx.fill();

          // 拟真塑料微高光边缘
          if (cellSize >= 14) {
            ctx.strokeStyle = 'rgba(0,0,0,0.12)';
            ctx.lineWidth = 1;
            ctx.stroke();

            // 拼豆中心微孔（当不显示色号时绘制）
            if (!drawCodes) {
              ctx.fillStyle = darkMode ? 'rgba(9,9,11,0.35)' : 'rgba(255,255,255,0.48)';
              ctx.beginPath();
              ctx.arc(centerX, centerY, holeRadius, 0, Math.PI * 2);
              ctx.fill();
            }
          }
        } else {
          ctx.fillStyle = bead.hex;
          ctx.fillRect(cx, cy, cellSize, cellSize);
        }

        // 高亮聚焦色号描边
        if (highlightedColorCode === code) {
          ctx.globalAlpha = 1;
          ctx.strokeStyle = '#2563EB';
          ctx.lineWidth = Math.max(1.5, cellSize * 0.08);
          ctx.strokeRect(cx + 1, cy + 1, cellSize - 2, cellSize - 2);
        }

        // 辅助模式已完成勾号
        if (isCompleted && cellSize >= 12) {
          ctx.globalAlpha = 0.95;
          ctx.strokeStyle = '#10B981';
          ctx.lineWidth = Math.max(1.6, cellSize * 0.1);
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(cx + cellSize * 0.28, cy + cellSize * 0.52);
          ctx.lineTo(cx + cellSize * 0.44, cy + cellSize * 0.68);
          ctx.lineTo(cx + cellSize * 0.74, cy + cellSize * 0.34);
          ctx.stroke();
        } else if (drawCodes && !isDimmedByHighlight && !isDimmedByRow) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = getContrastTextColor(bead.rgb);
          const fontSize = code.length >= 4 ? Math.floor(cellSize * 0.27) : Math.floor(cellSize * 0.32);
          ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, monospace`;
          ctx.fillText(code, cx + cellSize / 2, cy + cellSize / 2 + 0.5);
        }
      }
    }

    ctx.globalAlpha = 1;

    // 细网格线
    if (cellSize >= 7) {
      ctx.strokeStyle = darkMode ? 'rgba(255,255,255,0.08)' : 'rgba(24,24,27,0.10)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x <= grid.width; x++) {
        const px = Math.round(originX + x * cellSize) + 0.5;
        ctx.moveTo(px, originY);
        ctx.lineTo(px, originY + gridPxH);
      }
      for (let y = 0; y <= grid.height; y++) {
        const py = Math.round(originY + y * cellSize) + 0.5;
        ctx.moveTo(originX, py);
        ctx.lineTo(originX + gridPxW, py);
      }
      ctx.stroke();
    }

    // 每 5 格参考线
    if (cellSize >= 5) {
      ctx.strokeStyle = darkMode ? 'rgba(255,255,255,0.20)' : 'rgba(24,24,27,0.28)';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      for (let x = 0; x <= grid.width; x += 5) {
        const px = Math.round(originX + x * cellSize) + 0.5;
        ctx.moveTo(px, originY);
        ctx.lineTo(px, originY + gridPxH);
      }
      for (let y = 0; y <= grid.height; y += 5) {
        const py = Math.round(originY + y * cellSize) + 0.5;
        ctx.moveTo(originX, py);
        ctx.lineTo(originX + gridPxW, py);
      }
      ctx.stroke();
    }

    // 分板线
    if (showBoardGrid && boardSize > 0) {
      ctx.strokeStyle = '#3B82F6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let x = boardSize; x < grid.width; x += boardSize) {
        const px = originX + x * cellSize;
        ctx.moveTo(px, originY);
        ctx.lineTo(px, originY + gridPxH);
      }
      for (let y = boardSize; y < grid.height; y += boardSize) {
        const py = originY + y * cellSize;
        ctx.moveTo(originX, py);
        ctx.lineTo(originX + gridPxW, py);
      }
      ctx.stroke();
    }

    // 辅助模式行引导框
    if (mode === 'assist' && guideRow !== null && guideRow >= 0 && guideRow < grid.height) {
      const ry = originY + guideRow * cellSize;
      ctx.strokeStyle = '#10B981';
      ctx.lineWidth = 2;
      ctx.strokeRect(originX, ry, gridPxW, cellSize);
    }

    // 外框
    ctx.strokeStyle = darkMode ? '#52525B' : '#27272A';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(originX, originY, gridPxW, gridPxH);

    // 坐标标尺（当单元足够宽时在边缘绘制标号）
    if (cellSize >= 14) {
      ctx.fillStyle = darkMode ? '#E4E4E7' : '#52525B';
      ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      const step = cellSize >= 22 ? 1 : 5;
      for (let x = 0; x < grid.width; x++) {
        if ((x + 1) % step === 0 || x === 0) {
          ctx.fillText(String(x + 1), originX + x * cellSize + cellSize / 2, originY - 5);
        }
      }
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let y = 0; y < grid.height; y++) {
        if ((y + 1) % step === 0 || y === 0) {
          ctx.fillText(String(y + 1), originX - 6, originY + y * cellSize + cellSize / 2);
        }
      }
    }

    // 悬浮高亮框
    if (hoverInfo) {
      const hx = originX + hoverInfo.x * cellSize;
      const hy = originY + hoverInfo.y * cellSize;
      ctx.strokeStyle = darkMode ? '#FAFAFA' : '#18181B';
      ctx.lineWidth = 2;
      ctx.strokeRect(hx + 1, hy + 1, cellSize - 2, cellSize - 2);
    }

    ctx.restore();
  }, [
    viewport,
    originX,
    originY,
    gridPxW,
    gridPxH,
    cellSize,
    grid,
    colorMap,
    beadStyle,
    showCodes,
    showBoardGrid,
    boardSize,
    highlightedColorCode,
    completedIndices,
    guideRow,
    mode,
    darkMode,
    hoverInfo,
  ]);

  const getCellFromClient = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      const gx = Math.floor((lx - originX) / cellSize);
      const gy = Math.floor((ly - originY) / cellSize);
      if (gx < 0 || gx >= grid.width || gy < 0 || gy >= grid.height) return null;
      return { x: gx, y: gy };
    },
    [originX, originY, cellSize, grid.width, grid.height]
  );

  const updateHover = useCallback(
    (clientX: number, clientY: number) => {
      const cell = getCellFromClient(clientX, clientY);
      if (!cell) {
        setHoverInfo((prev) => (prev ? null : prev));
        return;
      }
      const code = grid.cells[cell.y * grid.width + cell.x];
      const bead = code ? colorMap.get(code) : null;
      setHoverInfo((prev) => {
        if (prev && prev.x === cell.x && prev.y === cell.y && prev.code === code) {
          return prev;
        }
        return {
          x: cell.x,
          y: cell.y,
          code,
          name: bead?.name ?? null,
          hex: bead?.hex ?? null,
        };
      });
    },
    [getCellFromClient, grid.cells, grid.width, colorMap]
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const isPanTrigger =
      e.button === 1 || e.button === 2 || spacePressed || (mode === 'edit' && tool === 'pan');

    if (isPanTrigger) {
      dragStateRef.current = {
        type: 'pan',
        startX: e.clientX,
        startY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        lastCellKey: '',
      };
      return;
    }

    const cell = getCellFromClient(e.clientX, e.clientY);
    if (!cell) return;

    if (mode === 'assist') {
      dragStateRef.current = {
        type: 'assist',
        startX: e.clientX,
        startY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        lastCellKey: `${cell.x},${cell.y}`,
      };
      onToggleCellComplete(cell.x, cell.y);
      return;
    }

    if (tool === 'eyedropper') {
      onPickColor(cell.x, cell.y);
      return;
    }

    if (tool === 'bucket') {
      onBucketFill(cell.x, cell.y);
      return;
    }

    if (tool === 'brush' || tool === 'eraser') {
      onBeginStroke();
      onPaintCell(cell.x, cell.y);
      dragStateRef.current = {
        type: 'paint',
        startX: e.clientX,
        startY: e.clientY,
        startPanX: pan.x,
        startPanY: pan.y,
        lastCellKey: `${cell.x},${cell.y}`,
      };
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    updateHover(e.clientX, e.clientY);

    const drag = dragStateRef.current;
    if (drag.type === 'pan') {
      setPan({
        x: drag.startPanX + (e.clientX - drag.startX),
        y: drag.startPanY + (e.clientY - drag.startY),
      });
      return;
    }

    if (drag.type === 'paint') {
      const cell = getCellFromClient(e.clientX, e.clientY);
      if (!cell) return;
      const key = `${cell.x},${cell.y}`;
      if (key !== drag.lastCellKey) {
        drag.lastCellKey = key;
        onPaintCell(cell.x, cell.y);
      }
    }
  };

  const handlePointerUp = () => {
    if (dragStateRef.current.type === 'paint') {
      onEndStroke();
    }
    dragStateRef.current.type = 'none';
  };

  const handleWheel = (e: ReactWheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    const nextZoom = Math.max(0.35, Math.min(8, zoom * factor));
    const ratio = nextZoom / zoom;

    const centerX = viewport.width / 2;
    const centerY = viewport.height / 2;

    setPan({
      x: mx - centerX - (mx - centerX - pan.x) * ratio,
      y: my - centerY - (my - centerY - pan.y) * ratio,
    });
    setZoom(nextZoom);
  };

  const cursorClass =
    spacePressed || (mode === 'edit' && tool === 'pan')
      ? 'cursor-grab active:cursor-grabbing'
      : mode === 'assist'
        ? 'cursor-pointer'
        : 'cursor-crosshair';

  const activeBead = activeColorCode ? colorMap.get(activeColorCode) : null;

  const TOOLS: { id: ToolId; label: string; shortcut: string; Icon: typeof PencilSimple }[] = [
    { id: 'brush', label: '画笔', shortcut: 'B', Icon: PencilSimple },
    { id: 'bucket', label: '填充', shortcut: 'G', Icon: PaintBucket },
    { id: 'eyedropper', label: '吸管', shortcut: 'I', Icon: Eyedropper },
    { id: 'eraser', label: '橡皮', shortcut: 'E', Icon: Eraser },
    { id: 'pan', label: '抓手', shortcut: 'H', Icon: Hand },
  ];

  return (
    <div
      ref={containerRef}
      className="relative flex-1 overflow-hidden bg-zinc-100 select-none dark:bg-zinc-950"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={() => setHoverInfo(null)}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className={`block h-full w-full touch-none ${cursorClass}`}
      />

      {/* 按住对比原图浮层 */}
      {isShowingOriginal && sourcePreviewUrl && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25 backdrop-blur-[1px]">
          <img
            src={sourcePreviewUrl}
            alt="原图对照"
            style={{ width: gridPxW, height: gridPxH }}
            className="rounded border-2 border-white object-fill shadow-2xl"
          />
        </div>
      )}

      {/* 左上角悬浮坐标/色号 HUD */}
      {hoverInfo && (
        <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-2 rounded-lg border border-zinc-200 bg-white/95 px-2.5 py-1.5 text-xs shadow-sm backdrop-blur-xs dark:border-zinc-700 dark:bg-zinc-900/95">
          <span className="font-mono text-zinc-500 dark:text-zinc-400">
            ({hoverInfo.x + 1}, {hoverInfo.y + 1})
          </span>
          {hoverInfo.code && hoverInfo.hex ? (
            <>
              <span
                style={{ backgroundColor: hoverInfo.hex }}
                className="h-3.5 w-3.5 rounded-xs border border-black/15"
              />
              <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                {hoverInfo.code}
              </span>
              <span className="text-zinc-600 dark:text-zinc-300">{hoverInfo.name}</span>
            </>
          ) : (
            <span className="text-zinc-400">空置</span>
          )}
        </div>
      )}

      {/* 底部浮动编辑工具条（不折行且居中自适应） */}
      {mode === 'edit' && (
        <div className="pointer-events-auto absolute bottom-3 left-1/2 flex max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-xl border border-zinc-200 bg-white/95 p-1 shadow-lg backdrop-blur-xs dark:border-zinc-700 dark:bg-zinc-900/95">
          {TOOLS.map(({ id, label, shortcut, Icon }) => {
            const active = tool === id;
            return (
              <button
                key={id}
                type="button"
                title={`${label} (${shortcut})`}
                aria-label={label}
                onClick={() => onToolChange(id)}
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 text-xs font-medium transition ${
                  active
                    ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                    : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
                }`}
              >
                <Icon size={15} className="shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}

          <div className="mx-1 h-4 w-px shrink-0 bg-zinc-200 dark:bg-zinc-700" />

          <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2">
            <span
              style={{ backgroundColor: activeBead?.hex ?? 'transparent' }}
              className="h-4 w-4 shrink-0 rounded-full border border-black/20"
            />
            <span className="font-mono text-xs font-medium text-zinc-800 dark:text-zinc-200">
              {activeBead ? activeBead.code : '无'}
            </span>
          </div>
        </div>
      )}

      {/* 右上角缩放控制器（与底部工具栏彻底解耦永不遮挡） */}
      <div className="absolute top-3 right-3 flex items-center gap-0.5 rounded-lg border border-zinc-200 bg-white/95 p-1 shadow-sm backdrop-blur-xs dark:border-zinc-700 dark:bg-zinc-900/95">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.35, z / 1.2))}
          aria-label="缩小"
          className="inline-flex h-7 w-7 items-center justify-center rounded text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <MagnifyingGlassMinus size={14} aria-hidden="true" />
        </button>
        <span className="w-11 text-center font-mono text-xs font-medium text-zinc-700 dark:text-zinc-300">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(8, z * 1.2))}
          aria-label="放大"
          className="inline-flex h-7 w-7 items-center justify-center rounded text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <MagnifyingGlassPlus size={14} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={fitToScreen}
          title="适应窗口"
          aria-label="适应窗口"
          className="inline-flex h-7 w-7 items-center justify-center rounded text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          <ArrowsOutSimple size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
