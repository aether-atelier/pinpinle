import {
  ArrowClockwise,
  ArrowCounterClockwise,
  CheckSquare,
  CirclesFour,
  DownloadSimple,
  GridFour,
  Hash,
  ImageSquare,
  Moon,
  PencilSimple,
  Sparkle,
  SquaresFour,
  Sun,
} from '@phosphor-icons/react';
import type { AppMode, BeadStyle } from '../core/types';

interface TopBarProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  onOpenImageClick: () => void;
  onLoadSampleClick: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  beadStyle: BeadStyle;
  onBeadStyleChange: (style: BeadStyle) => void;
  showCodes: boolean;
  onToggleCodes: () => void;
  showBoardGrid: boolean;
  onToggleBoardGrid: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenExport: () => void;
}

export function TopBar({
  mode,
  onModeChange,
  onOpenImageClick,
  onLoadSampleClick,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  beadStyle,
  onBeadStyleChange,
  showCodes,
  onToggleCodes,
  showBoardGrid,
  onToggleBoardGrid,
  darkMode,
  onToggleDarkMode,
  onOpenExport,
}: TopBarProps) {
  return (
    <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b border-zinc-200 bg-white px-3 dark:border-zinc-800 dark:bg-zinc-900">
      {/* 品牌与文件入口 */}
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 pr-1">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900">
            <CirclesFour size={17} weight="fill" aria-hidden="true" />
          </div>
          <span className="text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            BeadCraft
          </span>
        </div>

        <div className="h-4 w-px bg-zinc-200 dark:bg-zinc-800" />

        <button
          type="button"
          onClick={onOpenImageClick}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
        >
          <ImageSquare size={15} aria-hidden="true" />
          <span>打开图片</span>
        </button>

        <button
          type="button"
          onClick={onLoadSampleClick}
          className="hidden h-8 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 sm:inline-flex dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
        >
          <Sparkle size={14} aria-hidden="true" />
          <span>示例图</span>
        </button>
      </div>

      {/* 中央模式切换 */}
      <div
        role="tablist"
        aria-label="工作模式"
        className="flex items-center rounded-lg border border-zinc-200 bg-zinc-100 p-0.5 dark:border-zinc-800 dark:bg-zinc-950"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'edit'}
          onClick={() => onModeChange('edit')}
          className={`inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition ${
            mode === 'edit'
              ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
              : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
          }`}
        >
          <PencilSimple size={14} aria-hidden="true" />
          <span>图纸编辑</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'assist'}
          onClick={() => onModeChange('assist')}
          className={`inline-flex h-7 items-center gap-1.5 rounded-md px-3 text-xs font-medium transition ${
            mode === 'assist'
              ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
              : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
          }`}
        >
          <CheckSquare size={14} aria-hidden="true" />
          <span>拼豆辅助</span>
        </button>
      </div>

      {/* 右侧画布显示与导出操作 */}
      <div className="flex items-center gap-1">
        <div className="hidden items-center gap-0.5 md:flex">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="撤销 (Ctrl+Z)"
            aria-label="撤销"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-600 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ArrowCounterClockwise size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="重做 (Ctrl+Y)"
            aria-label="重做"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-600 transition hover:bg-zinc-100 disabled:cursor-not-allowed disabled:opacity-35 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ArrowClockwise size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="mx-1 hidden h-4 w-px bg-zinc-200 md:block dark:bg-zinc-800" />

        <div className="hidden items-center gap-0.5 sm:flex">
          <button
            type="button"
            onClick={() => onBeadStyleChange(beadStyle === 'circle' ? 'square' : 'circle')}
            title={beadStyle === 'circle' ? '切换为像素方块' : '切换为圆豆拟真'}
            aria-label="切换豆子样式"
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            {beadStyle === 'circle' ? (
              <CirclesFour size={15} aria-hidden="true" />
            ) : (
              <SquaresFour size={15} aria-hidden="true" />
            )}
            <span className="hidden lg:inline">{beadStyle === 'circle' ? '圆豆' : '方块'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleCodes}
            aria-pressed={showCodes}
            title="显示/隐藏色号"
            className={`inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium transition ${
              showCodes
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            <Hash size={14} aria-hidden="true" />
            <span className="hidden lg:inline">色号</span>
          </button>

          <button
            type="button"
            onClick={onToggleBoardGrid}
            aria-pressed={showBoardGrid}
            title="显示/隐藏分板参考线"
            className={`inline-flex h-8 items-center gap-1 rounded-md px-2 text-xs font-medium transition ${
              showBoardGrid
                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                : 'text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800'
            }`}
          >
            <GridFour size={15} aria-hidden="true" />
            <span className="hidden lg:inline">分板线</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleDarkMode}
          aria-label={darkMode ? '切换浅色主题' : '切换深色主题'}
          title={darkMode ? '浅色主题' : '深色主题'}
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
        >
          {darkMode ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
        </button>

        <button
          type="button"
          onClick={onOpenExport}
          className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-md bg-zinc-900 px-3 text-xs font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          <DownloadSimple size={15} weight="bold" aria-hidden="true" />
          <span>导出图纸</span>
        </button>
      </div>
    </header>
  );
}
