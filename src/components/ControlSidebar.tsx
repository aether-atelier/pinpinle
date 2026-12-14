import {
  ArrowClockwise,
  CaretDown,
  CaretUp,
  CheckCircle,
  Eye,
  FlipHorizontal,
  Link,
  LinkBreak,
  SlidersHorizontal,
  Trash,
} from '@phosphor-icons/react';
import { PALETTE_LIST } from '../core/palettes';
import type {
  AppMode,
  BrandId,
  ConversionOptions,
  DitherMode,
  SamplingMode,
} from '../core/types';

interface ControlSidebarProps {
  mode: AppMode;
  options: ConversionOptions;
  onOptionsChange: (patch: Partial<ConversionOptions>) => void;
  sourcePreviewUrl: string | null;
  aspectRatio: number;
  lockAspect: boolean;
  onToggleLockAspect: () => void;
  boardSize: number;
  onBoardSizeChange: (size: number) => void;
  onMirror: () => void;
  onRotate: () => void;
  isShowingOriginal: boolean;
  onShowOriginalChange: (show: boolean) => void;
  // 辅助模式参数
  totalBeads: number;
  completedBeads: number;
  guideRow: number | null;
  gridHeight: number;
  onGuideRowChange: (row: number | null) => void;
  onMarkRowComplete: (row: number) => void;
  onResetProgress: () => void;
}

const SIZE_PRESETS = [
  { label: '29×29 小板', w: 29, h: 29 },
  { label: '36×36 精选', w: 36, h: 36 },
  { label: '52×52 大板', w: 52, h: 52 },
  { label: '58×58 四拼', w: 58, h: 58 },
];

export function ControlSidebar({
  mode,
  options,
  onOptionsChange,
  sourcePreviewUrl,
  aspectRatio,
  lockAspect,
  onToggleLockAspect,
  boardSize,
  onBoardSizeChange,
  onMirror,
  onRotate,
  isShowingOriginal,
  onShowOriginalChange,
  totalBeads,
  completedBeads,
  guideRow,
  gridHeight,
  onGuideRowChange,
  onMarkRowComplete,
  onResetProgress,
}: ControlSidebarProps) {
  const handleWidthChange = (nextW: number) => {
    const clamped = Math.max(8, Math.min(150, Math.round(nextW) || 8));
    if (lockAspect && aspectRatio > 0) {
      const nextH = Math.max(8, Math.min(150, Math.round(clamped / aspectRatio)));
      onOptionsChange({ width: clamped, height: nextH });
    } else {
      onOptionsChange({ width: clamped });
    }
  };

  const handleHeightChange = (nextH: number) => {
    const clamped = Math.max(8, Math.min(150, Math.round(nextH) || 8));
    if (lockAspect && aspectRatio > 0) {
      const nextW = Math.max(8, Math.min(150, Math.round(clamped * aspectRatio)));
      onOptionsChange({ width: nextW, height: clamped });
    } else {
      onOptionsChange({ height: clamped });
    }
  };

  const handlePresetClick = (w: number, h: number) => {
    if (lockAspect && aspectRatio > 0) {
      if (aspectRatio >= 1) {
        onOptionsChange({
          width: w,
          height: Math.max(8, Math.min(150, Math.round(w / aspectRatio))),
        });
      } else {
        onOptionsChange({
          width: Math.max(8, Math.min(150, Math.round(h * aspectRatio))),
          height: h,
        });
      }
    } else {
      onOptionsChange({ width: w, height: h });
    }
  };

  if (mode === 'assist') {
    const percent = totalBeads > 0 ? Math.round((completedBeads / totalBeads) * 100) : 0;

    return (
      <aside className="flex h-full w-68 shrink-0 flex-col overflow-y-auto border-r border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">拼搭进度</span>
            <span className="font-mono text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              {percent}%
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-200"
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="mt-2 flex justify-between font-mono text-xs text-zinc-500 dark:text-zinc-400">
            <span>已完成 {completedBeads}</span>
            <span>总计 {totalBeads} 颗</span>
          </div>
        </div>

        {/* 行引导控制 */}
        <div className="space-y-3 border-b border-zinc-200 pb-4 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">逐行引导</span>
            <button
              type="button"
              onClick={() => onGuideRowChange(guideRow === null ? 0 : null)}
              className={`rounded-md px-2 py-1 text-xs font-medium transition ${
                guideRow !== null
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'border border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              {guideRow !== null ? '已开启' : '开启'}
            </button>
          </div>

          {guideRow !== null && (
            <div className="space-y-2 rounded-lg border border-zinc-200 p-2.5 dark:border-zinc-800">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  第 {guideRow + 1} / {gridHeight} 行
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="上一行"
                    disabled={guideRow <= 0}
                    onClick={() => onGuideRowChange(Math.max(0, guideRow - 1))}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-200 text-zinc-700 hover:bg-zinc-50 disabled:opacity-35 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <CaretUp size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="下一行"
                    disabled={guideRow >= gridHeight - 1}
                    onClick={() => onGuideRowChange(Math.min(gridHeight - 1, guideRow + 1))}
                    className="inline-flex h-7 w-7 items-center justify-center rounded border border-zinc-200 text-zinc-700 hover:bg-zinc-50 disabled:opacity-35 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
                  >
                    <CaretDown size={14} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onMarkRowComplete(guideRow);
                  if (guideRow < gridHeight - 1) {
                    onGuideRowChange(guideRow + 1);
                  }
                }}
                className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md bg-emerald-600 text-xs font-medium text-white transition hover:bg-emerald-700"
              >
                <CheckCircle size={15} weight="fill" aria-hidden="true" />
                <span>完成本行并进入下一行</span>
              </button>
            </div>
          )}
        </div>

        {/* 快速操作 */}
        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={onResetProgress}
            disabled={completedBeads === 0}
            className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <Trash size={14} aria-hidden="true" />
            <span>清空打卡进度</span>
          </button>
        </div>
      </aside>
    );
  }

  return (
    <aside className="flex h-full w-66 shrink-0 flex-col gap-3 overflow-y-auto border-r border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
      {/* 原图对比缩略图 */}
      {sourcePreviewUrl && (
        <div className="flex items-center gap-2.5 rounded-lg border border-zinc-200 bg-zinc-50 p-1.5 dark:border-zinc-800 dark:bg-zinc-950">
          <img
            src={sourcePreviewUrl}
            alt="原图预览"
            className="h-10 w-10 shrink-0 rounded border border-zinc-200 object-contain bg-white dark:border-zinc-700 dark:bg-zinc-900"
          />
          <div className="min-w-0 flex-1">
            <div className="font-mono text-xs font-medium text-zinc-800 dark:text-zinc-200">
              {options.width} × {options.height}
            </div>
            <button
              type="button"
              onMouseDown={() => onShowOriginalChange(true)}
              onMouseUp={() => onShowOriginalChange(false)}
              onMouseLeave={() => onShowOriginalChange(false)}
              onTouchStart={() => onShowOriginalChange(true)}
              onTouchEnd={() => onShowOriginalChange(false)}
              className={`mt-1 inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium transition ${
                isShowingOriginal
                  ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                  : 'bg-white text-zinc-600 shadow-2xs ring-1 ring-zinc-200 hover:text-zinc-900 dark:bg-zinc-800 dark:text-zinc-300 dark:ring-zinc-700'
              }`}
            >
              <Eye size={13} aria-hidden="true" />
              <span>按住对比原图</span>
            </button>
          </div>
        </div>
      )}

      {/* 尺寸与拼板规格 */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">图纸尺寸</h2>
          <button
            type="button"
            onClick={onToggleLockAspect}
            aria-pressed={lockAspect}
            title={lockAspect ? '已锁定宽高比' : '已解锁宽高比'}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            {lockAspect ? <Link size={13} aria-hidden="true" /> : <LinkBreak size={13} aria-hidden="true" />}
            <span>{lockAspect ? '锁比例' : '自由'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <label className="flex items-center justify-between rounded-md border border-zinc-200 px-2 py-1.5 text-xs dark:border-zinc-700">
            <span className="text-zinc-500">宽</span>
            <input
              type="number"
              min={8}
              max={150}
              value={options.width}
              onChange={(e) => handleWidthChange(Number(e.target.value))}
              className="w-14 bg-transparent text-right font-mono font-medium text-zinc-900 focus:outline-none dark:text-zinc-100"
            />
          </label>
          <label className="flex items-center justify-between rounded-md border border-zinc-200 px-2 py-1.5 text-xs dark:border-zinc-700">
            <span className="text-zinc-500">高</span>
            <input
              type="number"
              min={8}
              max={150}
              value={options.height}
              onChange={(e) => handleHeightChange(Number(e.target.value))}
              className="w-14 bg-transparent text-right font-mono font-medium text-zinc-900 focus:outline-none dark:text-zinc-100"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {SIZE_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => handlePresetClick(p.w, p.h)}
              className={`h-7 rounded-md border text-xs font-medium transition ${
                options.width === p.w && options.height === p.h
                  ? 'border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900'
                  : 'border-zinc-200 text-zinc-600 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <label className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
          <span>单块拼板</span>
          <select
            value={boardSize}
            onChange={(e) => onBoardSizeChange(Number(e.target.value))}
            className="h-7 rounded-md border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <option value={29}>29 × 29 标准板</option>
            <option value={52}>52 × 52 大板</option>
            <option value={0}>不划分拼板</option>
          </select>
        </label>
      </section>

      <div className="h-px bg-zinc-200 dark:bg-zinc-800" />

      {/* 品牌与限色 */}
      <section className="space-y-2.5">
        <h2 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">拼豆色卡</h2>

        <select
          aria-label="选择拼豆品牌"
          value={options.brandId}
          onChange={(e) => onOptionsChange({ brandId: e.target.value as BrandId })}
          className="h-8 w-full rounded-md border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100"
        >
          {PALETTE_LIST.map((b) => (
            <option key={b.id} value={b.id}>
              {b.name} ({b.colors.length}色)
            </option>
          ))}
        </select>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-600 dark:text-zinc-400">最大用色数</span>
            <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">
              {options.maxColors === 0 ? '不限制' : `${options.maxColors} 色`}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={48}
            step={2}
            value={options.maxColors}
            onChange={(e) => onOptionsChange({ maxColors: Number(e.target.value) })}
            className="w-full accent-zinc-900 dark:accent-zinc-100"
          />
        </div>
      </section>

      <div className="h-px bg-zinc-200 dark:bg-zinc-800" />

      {/* 采样、抖动与去背 */}
      <section className="space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
          <SlidersHorizontal size={14} aria-hidden="true" />
          <span>转换算法</span>
        </div>

        <label className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
          <span>采样方式</span>
          <select
            value={options.samplingMode}
            onChange={(e) => onOptionsChange({ samplingMode: e.target.value as SamplingMode })}
            className="h-7 rounded-md border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <option value="area">照片平滑</option>
            <option value="nearest">像素锐利</option>
          </select>
        </label>

        <label className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
          <span>色彩抖动</span>
          <select
            value={options.ditherMode}
            onChange={(e) => onOptionsChange({ ditherMode: e.target.value as DitherMode })}
            className="h-7 rounded-md border border-zinc-200 bg-white px-2 text-xs font-medium text-zinc-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200"
          >
            <option value="none">纯色无抖动</option>
            <option value="floyd-steinberg">Floyd-Steinberg</option>
            <option value="atkinson">Atkinson 保留高光</option>
          </select>
        </label>

        {options.ditherMode !== 'none' && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-600 dark:text-zinc-400">抖动强度</span>
              <span className="font-mono text-zinc-800 dark:text-zinc-200">
                {Math.round(options.ditherStrength * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.1}
              max={1}
              step={0.05}
              value={options.ditherStrength}
              onChange={(e) => onOptionsChange({ ditherStrength: Number(e.target.value) })}
              className="w-full accent-zinc-900 dark:accent-zinc-100"
            />
          </div>
        )}

        <label className="flex items-center justify-between pt-1 text-xs text-zinc-700 dark:text-zinc-300">
          <span>智能去背（四角抠图）</span>
          <input
            type="checkbox"
            checked={options.removeBackground}
            onChange={(e) => onOptionsChange({ removeBackground: e.target.checked })}
            className="h-4 w-4 rounded border-zinc-300 accent-zinc-900 dark:accent-zinc-100"
          />
        </label>

        {options.removeBackground && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-600 dark:text-zinc-400">背景容差</span>
              <span className="font-mono text-zinc-800 dark:text-zinc-200">
                {options.bgTolerance}
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={65}
              step={1}
              value={options.bgTolerance}
              onChange={(e) => onOptionsChange({ bgTolerance: Number(e.target.value) })}
              className="w-full accent-zinc-900 dark:accent-zinc-100"
            />
          </div>
        )}
      </section>

      <div className="h-px bg-zinc-200 dark:bg-zinc-800" />

      {/* 调色与几何变换 */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">画面微调</h2>
          <button
            type="button"
            onClick={() => onOptionsChange({ brightness: 0, contrast: 0, saturation: 8 })}
            className="text-xs text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200"
          >
            重置
          </button>
        </div>

        {[
          { key: 'brightness' as const, label: '亮度', val: options.brightness },
          { key: 'contrast' as const, label: '对比度', val: options.contrast },
          { key: 'saturation' as const, label: '饱和度', val: options.saturation },
        ].map((item) => (
          <div key={item.key} className="space-y-0.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-600 dark:text-zinc-400">{item.label}</span>
              <span className="font-mono text-zinc-800 dark:text-zinc-200">
                {item.val > 0 ? `+${item.val}` : item.val}
              </span>
            </div>
            <input
              type="range"
              min={-40}
              max={40}
              step={2}
              value={item.val}
              onChange={(e) => onOptionsChange({ [item.key]: Number(e.target.value) })}
              className="w-full accent-zinc-900 dark:accent-zinc-100"
            />
          </div>
        ))}

        <div className="grid grid-cols-2 gap-1.5 pt-2">
          <button
            type="button"
            onClick={onMirror}
            className="inline-flex h-7 items-center justify-center gap-1 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <FlipHorizontal size={14} aria-hidden="true" />
            <span>水平镜像</span>
          </button>
          <button
            type="button"
            onClick={onRotate}
            className="inline-flex h-7 items-center justify-center gap-1 rounded-md border border-zinc-200 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            <ArrowClockwise size={14} aria-hidden="true" />
            <span>旋转 90°</span>
          </button>
        </div>
      </section>
    </aside>
  );
}
