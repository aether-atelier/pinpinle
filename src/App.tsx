import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent as ReactDragEvent,
} from 'react';
import { Palette, Sliders } from '@phosphor-icons/react';
import { BeadCanvas } from './components/BeadCanvas';
import { ControlSidebar } from './components/ControlSidebar';
import { ExportModal } from './components/ExportModal';
import { PalettePanel } from './components/PalettePanel';
import { TopBar } from './components/TopBar';
import {
  DEFAULT_CONVERSION_OPTIONS,
  computeColorStats,
  convertBufferToBeadGrid,
  sampleImageToBuffer,
} from './core/converter';
import {
  floodFill,
  mirrorHorizontal,
  remapGridBrand,
  replaceColor,
  rotate90,
  setCell,
} from './core/gridOps';
import { getPalette } from './core/palettes';
import { createSampleImageCanvas } from './core/sampleImage';
import type {
  AppMode,
  BeadGrid,
  BeadStyle,
  ConversionOptions,
  ProjectFile,
  ToolId,
} from './core/types';

const STORAGE_THEME_KEY = 'beadcraft_theme';
const STORAGE_STATE_KEY = 'beadcraft_autosave_v1';
const MAX_HISTORY = 40;

interface SavedSession {
  grid: BeadGrid;
  boardSize: number;
  completedIndices: number[];
}

function loadSavedSession(): SavedSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_STATE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedSession;
    if (
      parsed?.grid &&
      Array.isArray(parsed.grid.cells) &&
      parsed.grid.cells.length === parsed.grid.width * parsed.grid.height
    ) {
      return parsed;
    }
  } catch {
    // 忽略损坏缓存
  }
  return null;
}

export default function App() {
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [mode, setMode] = useState<AppMode>('edit');
  const [tool, setTool] = useState<ToolId>('brush');
  const [beadStyle, setBeadStyle] = useState<BeadStyle>('circle');
  const [showCodes, setShowCodes] = useState<boolean>(true);
  const [showBoardGrid, setShowBoardGrid] = useState<boolean>(true);
  const [boardSize, setBoardSize] = useState<number>(29);
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [isShowingOriginal, setIsShowingOriginal] = useState<boolean>(false);
  const [exportOpen, setExportOpen] = useState<boolean>(false);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);

  // 窄屏响应式面板开关
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'controls' | 'palette'>('none');

  const [options, setOptions] = useState<ConversionOptions>(DEFAULT_CONVERSION_OPTIONS);
  const [sourceElement, setSourceElement] = useState<HTMLImageElement | HTMLCanvasElement | null>(
    null
  );
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<number>(1);
  const [isManuallyEdited, setIsManuallyEdited] = useState<boolean>(false);

  // 网格与撤销/重做栈
  const [grid, setGrid] = useState<BeadGrid>(() => {
    const saved = loadSavedSession();
    if (saved) return saved.grid;
    const sample = createSampleImageCanvas();
    const buf = sampleImageToBuffer(
      sample,
      DEFAULT_CONVERSION_OPTIONS.width,
      DEFAULT_CONVERSION_OPTIONS.height,
      'nearest'
    );
    return convertBufferToBeadGrid(buf, DEFAULT_CONVERSION_OPTIONS);
  });
  const [past, setPast] = useState<BeadGrid[]>([]);
  const [future, setFuture] = useState<BeadGrid[]>([]);

  // 连续落笔快照
  const strokeSnapshotRef = useRef<BeadGrid | null>(null);
  const gridRef = useRef<BeadGrid>(grid);
  gridRef.current = grid;

  // 辅助与高亮状态
  const [activeColorCode, setActiveColorCode] = useState<string | null>(() => {
    const first = grid.cells.find((c): c is string => c !== null);
    return first ?? getPalette(grid.brandId).colors[0]?.code ?? null;
  });
  const [highlightedColorCode, setHighlightedColorCode] = useState<string | null>(null);
  const [guideRow, setGuideRow] = useState<number | null>(null);
  const [completedIndices, setCompletedIndices] = useState<Set<number>>(() => {
    const saved = loadSavedSession();
    return new Set(saved?.completedIndices ?? []);
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // 初始化示例原图预览用于"按住对比原图"及实时重新采样
  useEffect(() => {
    const sample = createSampleImageCanvas();
    setSourceElement(sample);
    setSourcePreviewUrl(sample.toDataURL('image/png'));
    setAspectRatio(1);
    const saved = loadSavedSession();
    if (saved) {
      setBoardSize(saved.boardSize);
      setOptions((prev) => ({
        ...prev,
        width: saved.grid.width,
        height: saved.grid.height,
        brandId: saved.grid.brandId,
      }));
    }
  }, []);

  // 主题同步到 <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // 忽略存储异常
    }
  }, [darkMode]);

  // 自动保存当前图纸与打卡进度
  useEffect(() => {
    try {
      const payload: SavedSession = {
        grid,
        boardSize,
        completedIndices: Array.from(completedIndices),
      };
      localStorage.setItem(STORAGE_STATE_KEY, JSON.stringify(payload));
    } catch {
      // 忽略超出配额异常
    }
  }, [grid, boardSize, completedIndices]);

  const commitGridChange = useCallback((nextGrid: BeadGrid, markManual = true) => {
    setGrid((prev) => {
      if (prev === nextGrid) return prev;
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), prev]);
      setFuture([]);
      return nextGrid;
    });
    if (markManual) setIsManuallyEdited(true);
  }, []);

  const handleUndo = useCallback(() => {
    setPast((p) => {
      if (p.length === 0) return p;
      const previous = p[p.length - 1];
      setGrid((curr) => {
        setFuture((f) => [curr, ...f.slice(0, MAX_HISTORY - 1)]);
        return previous;
      });
      return p.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setFuture((f) => {
      if (f.length === 0) return f;
      const next = f[0];
      setGrid((curr) => {
        setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), curr]);
        return next;
      });
      return f.slice(1);
    });
  }, []);

  // 从源图像重新生成图纸
  const regenerateFromSource = useCallback(
    (src: HTMLImageElement | HTMLCanvasElement, nextOpts: ConversionOptions, pushHistory = true) => {
      const buf = sampleImageToBuffer(src, nextOpts.width, nextOpts.height, nextOpts.samplingMode);
      const nextGrid = convertBufferToBeadGrid(buf, nextOpts);
      if (pushHistory) {
        commitGridChange(nextGrid, false);
      } else {
        setGrid(nextGrid);
        setIsManuallyEdited(false);
      }
      setCompletedIndices(new Set());
      setHighlightedColorCode(null);
      const firstCode = nextGrid.cells.find((c): c is string => c !== null);
      if (firstCode) setActiveColorCode(firstCode);
    },
    [commitGridChange]
  );

  // 加载用户上传的图片文件
  const handleImageFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) return;
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const img = new Image();
        img.onload = () => {
          const ratio = img.naturalWidth / Math.max(1, img.naturalHeight);
          setAspectRatio(ratio);
          setSourceElement(img);
          setSourcePreviewUrl(dataUrl);

          const baseW = options.width;
          const nextH = lockAspect
            ? Math.max(8, Math.min(150, Math.round(baseW / ratio)))
            : options.height;

          const nextOpts: ConversionOptions = {
            ...options,
            height: nextH,
            samplingMode: 'area',
          };
          setOptions(nextOpts);
          regenerateFromSource(img, nextOpts, true);
          setMode('edit');
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    },
    [options, lockAspect, regenerateFromSource]
  );

  const handleLoadSample = useCallback(() => {
    const sample = createSampleImageCanvas();
    setSourceElement(sample);
    setSourcePreviewUrl(sample.toDataURL('image/png'));
    setAspectRatio(1);
    const nextOpts: ConversionOptions = {
      ...DEFAULT_CONVERSION_OPTIONS,
      brandId: options.brandId,
      samplingMode: 'nearest',
    };
    setOptions(nextOpts);
    regenerateFromSource(sample, nextOpts, true);
    setMode('edit');
  }, [options.brandId, regenerateFromSource]);

  const handleOptionsChange = useCallback(
    (patch: Partial<ConversionOptions>) => {
      const nextOpts = { ...options, ...patch };
      setOptions(nextOpts);

      // 若只是切换品牌且已手动精细修图（未更改尺寸/抖动等生成参数），则保留编辑结构直接品牌映射
      const onlyBrandChanged =
        Object.keys(patch).length === 1 && patch.brandId !== undefined;
      if (onlyBrandChanged && isManuallyEdited) {
        const remapped = remapGridBrand(gridRef.current, nextOpts.brandId);
        commitGridChange(remapped, true);
        const firstCode = remapped.cells.find((c): c is string => c !== null);
        setActiveColorCode(firstCode ?? getPalette(nextOpts.brandId).colors[0]?.code ?? null);
        setHighlightedColorCode(null);
        return;
      }

      if (sourceElement) {
        regenerateFromSource(sourceElement, nextOpts, true);
      }
    },
    [options, isManuallyEdited, sourceElement, commitGridChange, regenerateFromSource]
  );

  // 画布编辑回调
  const handleBeginStroke = useCallback(() => {
    strokeSnapshotRef.current = gridRef.current;
  }, []);

  const handlePaintCell = useCallback(
    (x: number, y: number) => {
      const targetCode = tool === 'eraser' ? null : activeColorCode;
      if (tool === 'brush' && !targetCode) return;
      setGrid((prev) => setCell(prev, x, y, targetCode));
    },
    [tool, activeColorCode]
  );

  const handleEndStroke = useCallback(() => {
    const snap = strokeSnapshotRef.current;
    strokeSnapshotRef.current = null;
    if (snap && snap !== gridRef.current) {
      setPast((p) => [...p.slice(-(MAX_HISTORY - 1)), snap]);
      setFuture([]);
      setIsManuallyEdited(true);
    }
  }, []);

  const handleBucketFill = useCallback(
    (x: number, y: number) => {
      if (!activeColorCode) return;
      commitGridChange(floodFill(gridRef.current, x, y, activeColorCode), true);
    },
    [activeColorCode, commitGridChange]
  );

  const handlePickColor = useCallback((x: number, y: number) => {
    const code = gridRef.current.cells[y * gridRef.current.width + x];
    if (code) {
      setActiveColorCode(code);
      setTool('brush');
    }
  }, []);

  const handleToggleCellComplete = useCallback((x: number, y: number) => {
    const idx = y * gridRef.current.width + x;
    if (!gridRef.current.cells[idx]) return;
    setCompletedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }, []);

  const handleToggleColorCompleted = useCallback((code: string) => {
    const cells = gridRef.current.cells;
    const indices: number[] = [];
    for (let i = 0; i < cells.length; i++) {
      if (cells[i] === code) indices.push(i);
    }
    if (indices.length === 0) return;

    setCompletedIndices((prev) => {
      const allDone = indices.every((i) => prev.has(i));
      const next = new Set(prev);
      for (const idx of indices) {
        if (allDone) next.delete(idx);
        else next.add(idx);
      }
      return next;
    });
  }, []);

  const handleMarkRowComplete = useCallback((row: number) => {
    const { width, height, cells } = gridRef.current;
    if (row < 0 || row >= height) return;
    setCompletedIndices((prev) => {
      const next = new Set(prev);
      for (let x = 0; x < width; x++) {
        const idx = row * width + x;
        if (cells[idx]) next.add(idx);
      }
      return next;
    });
  }, []);

  // 全局快捷键：撤销/重做/工具切换/行引导步进
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if (mode === 'edit') {
        switch (e.key.toLowerCase()) {
          case 'b':
            setTool('brush');
            break;
          case 'g':
            setTool('bucket');
            break;
          case 'i':
            setTool('eyedropper');
            break;
          case 'e':
            setTool('eraser');
            break;
          case 'h':
            setTool('pan');
            break;
        }
      } else if (guideRow !== null) {
        if (e.key === 'ArrowUp') {
          e.preventDefault();
          setGuideRow((r) => (r !== null ? Math.max(0, r - 1) : 0));
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          setGuideRow((r) => (r !== null ? Math.min(gridRef.current.height - 1, r + 1) : 0));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, guideRow, handleUndo, handleRedo]);

  // 统计数据
  const stats = useMemo(
    () => computeColorStats(grid, completedIndices),
    [grid, completedIndices]
  );

  const totalBeads = useMemo(
    () => stats.reduce((acc, s) => acc + s.count, 0),
    [stats]
  );

  const completedBeads = useMemo(
    () => stats.reduce((acc, s) => acc + s.completedCount, 0),
    [stats]
  );

  const boardCount = useMemo(() => {
    if (boardSize <= 0) return 1;
    return Math.ceil(grid.width / boardSize) * Math.ceil(grid.height / boardSize);
  }, [grid.width, grid.height, boardSize]);

  // 拖拽文件上传
  const handleDragOver = (e: ReactDragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDraggingFile) setIsDraggingFile(true);
  };

  const handleDragLeave = (e: ReactDragEvent<HTMLDivElement>) => {
    if (e.currentTarget === e.target) {
      setIsDraggingFile(false);
    }
  };

  const handleDrop = (e: ReactDragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleImageFile(file);
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex h-screen flex-col overflow-hidden bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleImageFile(file);
          e.target.value = '';
        }}
      />

      <TopBar
        mode={mode}
        onModeChange={(nextMode) => {
          setMode(nextMode);
          if (nextMode === 'edit') setGuideRow(null);
        }}
        onOpenImageClick={() => fileInputRef.current?.click()}
        onLoadSampleClick={handleLoadSample}
        canUndo={past.length > 0}
        canRedo={future.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        beadStyle={beadStyle}
        onBeadStyleChange={setBeadStyle}
        showCodes={showCodes}
        onToggleCodes={() => setShowCodes((v) => !v)}
        showBoardGrid={showBoardGrid}
        onToggleBoardGrid={() => setShowBoardGrid((v) => !v)}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((v) => !v)}
        onOpenExport={() => setExportOpen(true)}
      />

      {/* 主工作区 */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* 桌面端左侧栏 */}
        <div className="hidden h-full lg:block">
          <ControlSidebar
            mode={mode}
            options={options}
            onOptionsChange={handleOptionsChange}
            sourcePreviewUrl={sourcePreviewUrl}
            aspectRatio={aspectRatio}
            lockAspect={lockAspect}
            onToggleLockAspect={() => setLockAspect((v) => !v)}
            boardSize={boardSize}
            onBoardSizeChange={setBoardSize}
            onMirror={() => commitGridChange(mirrorHorizontal(grid), true)}
            onRotate={() => {
              const rotated = rotate90(grid);
              setOptions((prev) => ({
                ...prev,
                width: rotated.width,
                height: rotated.height,
              }));
              commitGridChange(rotated, true);
            }}
            isShowingOriginal={isShowingOriginal}
            onShowOriginalChange={setIsShowingOriginal}
            totalBeads={totalBeads}
            completedBeads={completedBeads}
            guideRow={guideRow}
            gridHeight={grid.height}
            onGuideRowChange={setGuideRow}
            onMarkRowComplete={handleMarkRowComplete}
            onResetProgress={() => setCompletedIndices(new Set())}
          />
        </div>

        {/* 中央交互画布 */}
        <BeadCanvas
          grid={grid}
          mode={mode}
          tool={tool}
          onToolChange={setTool}
          activeColorCode={activeColorCode}
          beadStyle={beadStyle}
          showCodes={showCodes}
          showBoardGrid={showBoardGrid}
          boardSize={boardSize}
          highlightedColorCode={highlightedColorCode}
          completedIndices={completedIndices}
          guideRow={guideRow}
          isShowingOriginal={isShowingOriginal}
          sourcePreviewUrl={sourcePreviewUrl}
          darkMode={darkMode}
          onBeginStroke={handleBeginStroke}
          onPaintCell={handlePaintCell}
          onEndStroke={handleEndStroke}
          onBucketFill={handleBucketFill}
          onPickColor={handlePickColor}
          onToggleCellComplete={handleToggleCellComplete}
        />

        {/* 桌面端右侧色号清单 */}
        <div className="hidden h-full md:block">
          <PalettePanel
            mode={mode}
            brandId={grid.brandId}
            stats={stats}
            totalBeads={totalBeads}
            boardCount={boardCount}
            activeColorCode={activeColorCode}
            highlightedColorCode={highlightedColorCode}
            onSelectBrushColor={(code) => {
              setActiveColorCode(code);
              if (tool === 'eraser' || tool === 'pan' || tool === 'eyedropper') {
                setTool('brush');
              }
            }}
            onToggleHighlightColor={(code) =>
              setHighlightedColorCode((prev) => (prev === code ? null : code))
            }
            onReplaceColor={(fromCode, toCode) => {
              commitGridChange(replaceColor(grid, fromCode, toCode), true);
              if (activeColorCode === fromCode) setActiveColorCode(toCode);
              if (highlightedColorCode === fromCode) setHighlightedColorCode(toCode);
            }}
            onToggleColorCompleted={handleToggleColorCompleted}
          />
        </div>

        {/* 窄屏快捷抽屉开关 */}
        <div className="pointer-events-none absolute left-3 bottom-4 flex gap-2 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileDrawer((d) => (d === 'controls' ? 'none' : 'controls'))}
            className="pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white/95 px-2.5 text-xs font-medium text-zinc-800 shadow-md dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-100"
          >
            <Sliders size={14} aria-hidden="true" />
            <span>参数</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileDrawer((d) => (d === 'palette' ? 'none' : 'palette'))}
            className="pointer-events-auto inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white/95 px-2.5 text-xs font-medium text-zinc-800 shadow-md md:hidden dark:border-zinc-700 dark:bg-zinc-900/95 dark:text-zinc-100"
          >
            <Palette size={14} aria-hidden="true" />
            <span>色卡</span>
          </button>
        </div>

        {/* 窄屏抽屉浮层 */}
        {mobileDrawer !== 'none' && (
          <div className="absolute inset-0 z-40 flex bg-black/40 lg:hidden">
            {mobileDrawer === 'controls' && (
              <div className="h-full shadow-2xl">
                <ControlSidebar
                  mode={mode}
                  options={options}
                  onOptionsChange={handleOptionsChange}
                  sourcePreviewUrl={sourcePreviewUrl}
                  aspectRatio={aspectRatio}
                  lockAspect={lockAspect}
                  onToggleLockAspect={() => setLockAspect((v) => !v)}
                  boardSize={boardSize}
                  onBoardSizeChange={setBoardSize}
                  onMirror={() => commitGridChange(mirrorHorizontal(grid), true)}
                  onRotate={() => commitGridChange(rotate90(grid), true)}
                  isShowingOriginal={isShowingOriginal}
                  onShowOriginalChange={setIsShowingOriginal}
                  totalBeads={totalBeads}
                  completedBeads={completedBeads}
                  guideRow={guideRow}
                  gridHeight={grid.height}
                  onGuideRowChange={setGuideRow}
                  onMarkRowComplete={handleMarkRowComplete}
                  onResetProgress={() => setCompletedIndices(new Set())}
                />
              </div>
            )}
            {mobileDrawer === 'palette' && (
              <div className="ml-auto h-full shadow-2xl">
                <PalettePanel
                  mode={mode}
                  brandId={grid.brandId}
                  stats={stats}
                  totalBeads={totalBeads}
                  boardCount={boardCount}
                  activeColorCode={activeColorCode}
                  highlightedColorCode={highlightedColorCode}
                  onSelectBrushColor={(code) => {
                    setActiveColorCode(code);
                    setTool('brush');
                  }}
                  onToggleHighlightColor={(code) =>
                    setHighlightedColorCode((prev) => (prev === code ? null : code))
                  }
                  onReplaceColor={(fromCode, toCode) =>
                    commitGridChange(replaceColor(grid, fromCode, toCode), true)
                  }
                  onToggleColorCompleted={handleToggleColorCompleted}
                />
              </div>
            )}
            <button
              type="button"
              aria-label="关闭抽屉"
              onClick={() => setMobileDrawer('none')}
              className="flex-1"
            />
          </div>
        )}
      </main>

      {/* 拖拽上传全局提示框 */}
      {isDraggingFile && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/60 backdrop-blur-xs">
          <div className="rounded-xl border-2 border-dashed border-white/80 bg-zinc-900/90 px-8 py-6 text-sm font-medium text-white shadow-2xl">
            释放鼠标以导入图片并生成拼豆图纸
          </div>
        </div>
      )}

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        grid={grid}
        boardSize={boardSize}
        completedIndices={completedIndices}
        onImportProject={(project: ProjectFile) => {
          commitGridChange(project.grid, true);
          setBoardSize(project.boardSize ?? 29);
          setCompletedIndices(new Set(project.completedIndices ?? []));
          setOptions((prev) => ({
            ...prev,
            width: project.grid.width,
            height: project.grid.height,
            brandId: project.grid.brandId,
          }));
        }}
      />
    </div>
  );
}
