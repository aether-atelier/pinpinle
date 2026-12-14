import { useMemo, useState } from 'react';
import { ArrowsLeftRight, Check, MagnifyingGlass, X } from '@phosphor-icons/react';
import { getContrastTextColor } from '../core/color';
import { getPalette } from '../core/palettes';
import type { AppMode, BrandId, ColorStat } from '../core/types';

interface PalettePanelProps {
  mode: AppMode;
  brandId: BrandId;
  stats: ColorStat[];
  totalBeads: number;
  boardCount: number;
  activeColorCode: string | null;
  highlightedColorCode: string | null;
  onSelectBrushColor: (code: string) => void;
  onToggleHighlightColor: (code: string) => void;
  onReplaceColor: (fromCode: string, toCode: string) => void;
  onToggleColorCompleted: (code: string) => void;
}

export function PalettePanel({
  mode,
  brandId,
  stats,
  totalBeads,
  boardCount,
  activeColorCode,
  highlightedColorCode,
  onSelectBrushColor,
  onToggleHighlightColor,
  onReplaceColor,
  onToggleColorCompleted,
}: PalettePanelProps) {
  const [tab, setTab] = useState<'used' | 'all'>('used');
  const [query, setQuery] = useState('');
  const [replacingFrom, setReplacingFrom] = useState<string | null>(null);

  const palette = getPalette(brandId);

  const filteredPalette = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return palette.colors;
    return palette.colors.filter(
      (c) => c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
    );
  }, [palette.colors, query]);

  const filteredStats = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stats;
    return stats.filter(
      (s) =>
        s.color.code.toLowerCase().includes(q) ||
        s.color.name.toLowerCase().includes(q)
    );
  }, [stats, query]);

  return (
    <aside className="flex h-full w-72 shrink-0 flex-col border-l border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
      {/* 统计摘要 */}
      <div className="grid grid-cols-3 divide-x divide-zinc-200 border-b border-zinc-200 bg-zinc-50 py-2.5 text-center dark:divide-zinc-800 dark:border-zinc-800 dark:bg-zinc-950">
        <div>
          <div className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {totalBeads}
          </div>
          <div className="text-[11px] text-zinc-500">总颗粒</div>
        </div>
        <div>
          <div className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {stats.length}
          </div>
          <div className="text-[11px] text-zinc-500">用色数</div>
        </div>
        <div>
          <div className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {boardCount}
          </div>
          <div className="text-[11px] text-zinc-500">拼板数</div>
        </div>
      </div>

      {/* 标签与搜索 */}
      <div className="space-y-2 border-b border-zinc-200 p-2.5 dark:border-zinc-800">
        {mode === 'edit' && (
          <div className="grid grid-cols-2 rounded-md bg-zinc-100 p-0.5 dark:bg-zinc-950">
            <button
              type="button"
              onClick={() => {
                setTab('used');
                setReplacingFrom(null);
              }}
              className={`h-7 rounded text-xs font-medium transition ${
                tab === 'used'
                  ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
              }`}
            >
              当前配色 ({stats.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('all');
                setReplacingFrom(null);
              }}
              className={`h-7 rounded text-xs font-medium transition ${
                tab === 'all'
                  ? 'bg-white text-zinc-900 shadow-2xs dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400'
              }`}
            >
              全部色卡 ({palette.colors.length})
            </button>
          </div>
        )}

        <div className="relative">
          <MagnifyingGlass
            size={14}
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索色号或名称..."
            className="h-7 w-full rounded-md border border-zinc-200 bg-zinc-50 pl-8 pr-7 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="清除搜索"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X size={13} aria-hidden="true" />
            </button>
          )}
        </div>

        {replacingFrom && (
          <div className="flex items-center justify-between rounded-md bg-blue-50 px-2.5 py-1.5 text-xs text-blue-700 dark:bg-blue-950/60 dark:text-blue-300">
            <span>选择目标色替换 {replacingFrom}</span>
            <button
              type="button"
              onClick={() => setReplacingFrom(null)}
              className="font-medium underline"
            >
              取消
            </button>
          </div>
        )}
      </div>

      {/* 列表内容 */}
      <div className="flex-1 overflow-y-auto p-2">
        {mode === 'edit' && tab === 'all' ? (
          <div className="grid grid-cols-4 gap-1.5">
            {filteredPalette.map((color) => {
              const isSelected = activeColorCode === color.code;
              const textColor = getContrastTextColor(color.rgb);
              return (
                <button
                  key={color.code}
                  type="button"
                  title={`${color.code} ${color.name} (${color.hex})`}
                  onClick={() => {
                    if (replacingFrom) {
                      onReplaceColor(replacingFrom, color.code);
                      setReplacingFrom(null);
                    } else {
                      onSelectBrushColor(color.code);
                    }
                  }}
                  style={{ backgroundColor: color.hex, color: textColor }}
                  className={`flex h-11 flex-col items-center justify-center rounded-md border text-[10px] font-semibold transition ${
                    isSelected
                      ? 'ring-2 ring-zinc-900 ring-offset-1 dark:ring-white dark:ring-offset-zinc-900'
                      : 'border-black/10 hover:scale-[1.03]'
                  }`}
                >
                  <span className="font-mono leading-tight">{color.code}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-1">
            {filteredStats.map((stat) => {
              const { color, count, completedCount } = stat;
              const isBrush = activeColorCode === color.code;
              const isHighlighted = highlightedColorCode === color.code;
              const isDone = count > 0 && completedCount === count;

              return (
                <div
                  key={color.code}
                  className={`group flex items-center gap-2 rounded-md border px-2 py-1.5 transition ${
                    isHighlighted
                      ? 'border-blue-500 bg-blue-50/70 dark:border-blue-400 dark:bg-blue-950/40'
                      : isBrush && mode === 'edit'
                        ? 'border-zinc-900 bg-zinc-50 dark:border-zinc-200 dark:bg-zinc-800'
                        : 'border-transparent hover:bg-zinc-50 dark:hover:bg-zinc-800/70'
                  }`}
                >
                  {/* 色块点击：编辑模式设为画笔，辅助模式切换高亮聚焦 */}
                  <button
                    type="button"
                    onClick={() => {
                      if (replacingFrom) {
                        onReplaceColor(replacingFrom, color.code);
                        setReplacingFrom(null);
                        return;
                      }
                      if (mode === 'edit') {
                        onSelectBrushColor(color.code);
                      } else {
                        onToggleHighlightColor(color.code);
                      }
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    <span
                      style={{ backgroundColor: color.hex }}
                      className="h-6 w-6 shrink-0 rounded border border-black/15 shadow-2xs"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                          {color.code}
                        </span>
                        <span className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                          {color.name}
                        </span>
                      </div>
                      {mode === 'assist' && (
                        <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
                          <div
                            className="h-full bg-emerald-500 transition-all"
                            style={{ width: `${(completedCount / count) * 100}%` }}
                          />
                        </div>
                      )}
                    </div>
                  </button>

                  {/* 数量与快捷动作 */}
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleHighlightColor(color.code)}
                      title={isHighlighted ? '取消高亮' : '在画布中聚焦此色号'}
                      className={`rounded px-1.5 py-0.5 font-mono text-xs font-medium transition ${
                        isHighlighted
                          ? 'bg-blue-600 text-white'
                          : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700'
                      }`}
                    >
                      {mode === 'assist' ? `${completedCount}/${count}` : `${count}`}
                    </button>

                    {mode === 'edit' ? (
                      <button
                        type="button"
                        title="全局替换为其他颜色"
                        aria-label={`替换色号 ${color.code}`}
                        onClick={() => {
                          setReplacingFrom(color.code);
                          setTab('all');
                        }}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-zinc-400 opacity-0 transition hover:bg-zinc-200 hover:text-zinc-800 group-hover:opacity-100 dark:hover:bg-zinc-700 dark:hover:text-zinc-100"
                      >
                        <ArrowsLeftRight size={13} aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        title={isDone ? '取消整色标记' : '标记此色号全部完成'}
                        aria-label={`标记色号 ${color.code} 完成`}
                        onClick={() => onToggleColorCompleted(color.code)}
                        className={`inline-flex h-6 w-6 items-center justify-center rounded transition ${
                          isDone
                            ? 'bg-emerald-500 text-white'
                            : 'border border-zinc-300 text-transparent hover:border-emerald-500 dark:border-zinc-600'
                        }`}
                      >
                        <Check size={13} weight="bold" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredStats.length === 0 && (
              <div className="py-8 text-center text-xs text-zinc-400">无匹配色号</div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
