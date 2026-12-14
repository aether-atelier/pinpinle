import { useRef, useState } from 'react';
import {
  FileCode,
  FileCsv,
  FilePdf,
  FolderOpen,
  Image,
  X,
} from '@phosphor-icons/react';
import {
  exportBomCsv,
  exportPatternPdf,
  exportPatternPng,
  exportProjectJson,
  parseProjectJson,
} from '../core/exporter';
import type { BeadGrid, ProjectFile } from '../core/types';

interface ExportModalProps {
  open: boolean;
  onClose: () => void;
  grid: BeadGrid;
  boardSize: number;
  completedIndices: ReadonlySet<number>;
  onImportProject: (project: ProjectFile) => void;
}

export function ExportModal({
  open,
  onClose,
  grid,
  boardSize,
  completedIndices,
  onImportProject,
}: ExportModalProps) {
  const [title, setTitle] = useState('我的拼豆图纸');
  const [showCodes, setShowCodes] = useState(true);
  const [showCoords, setShowCoords] = useState(true);
  const [showLegend, setShowLegend] = useState(true);
  const [exportBoardSize, setExportBoardSize] = useState(boardSize);
  const [busy, setBusy] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const handlePng = async () => {
    setBusy('png');
    setErrorMsg(null);
    try {
      await exportPatternPng(grid, {
        title,
        showCodes,
        showCoords,
        showLegend,
        boardSize: exportBoardSize,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PNG 导出失败');
    } finally {
      setBusy(null);
    }
  };

  const handlePdf = () => {
    setBusy('pdf');
    setErrorMsg(null);
    try {
      exportPatternPdf(grid, {
        title,
        showCodes,
        showCoords,
        showLegend,
        boardSize: exportBoardSize,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'PDF 导出失败');
    } finally {
      setBusy(null);
    }
  };

  const handleImportFile = async (file: File) => {
    setErrorMsg(null);
    try {
      const text = await file.text();
      const project = parseProjectJson(text);
      onImportProject(project);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '工程文件解析失败');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="导出与工程管理"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-md rounded-xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800">
          <h2 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">导出图纸与清单</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-4 p-4">
          <label className="block space-y-1">
            <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">图纸标题</span>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="h-8 w-full rounded-md border border-zinc-200 bg-zinc-50 px-2.5 text-xs text-zinc-900 focus:border-zinc-400 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </label>

          <div className="grid grid-cols-2 gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
            <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={showCodes}
                onChange={(e) => setShowCodes(e.target.checked)}
                className="h-3.5 w-3.5 accent-zinc-900 dark:accent-zinc-100"
              />
              <span>标注色号</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={showCoords}
                onChange={(e) => setShowCoords(e.target.checked)}
                className="h-3.5 w-3.5 accent-zinc-900 dark:accent-zinc-100"
              />
              <span>行列坐标</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-zinc-700 dark:text-zinc-300">
              <input
                type="checkbox"
                checked={showLegend}
                onChange={(e) => setShowLegend(e.target.checked)}
                className="h-3.5 w-3.5 accent-zinc-900 dark:accent-zinc-100"
              />
              <span>底部配料表</span>
            </label>
            <label className="flex items-center justify-between text-xs text-zinc-700 dark:text-zinc-300">
              <span>分板</span>
              <select
                value={exportBoardSize}
                onChange={(e) => setExportBoardSize(Number(e.target.value))}
                className="h-6 rounded border border-zinc-200 bg-white px-1.5 text-xs dark:border-zinc-700 dark:bg-zinc-800"
              >
                <option value={29}>29×29</option>
                <option value={52}>52×52</option>
                <option value={0}>不分页</option>
              </select>
            </label>
          </div>

          {errorMsg && (
            <div className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-600 dark:bg-red-950/60 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={busy !== null}
              onClick={handlePng}
              className="flex h-10 items-center justify-center gap-2 rounded-lg bg-zinc-900 text-xs font-medium text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              <Image size={16} aria-hidden="true" />
              <span>{busy === 'png' ? '生成中...' : '高清 PNG 图纸'}</span>
            </button>

            <button
              type="button"
              disabled={busy !== null}
              onClick={handlePdf}
              className="flex h-10 items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white text-xs font-medium text-zinc-800 transition hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
            >
              <FilePdf size={16} aria-hidden="true" />
              <span>{busy === 'pdf' ? '生成中...' : 'PDF 分板打印'}</span>
            </button>

            <button
              type="button"
              onClick={() => exportBomCsv(grid)}
              className="flex h-9 items-center justify-center gap-2 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <FileCsv size={15} aria-hidden="true" />
              <span>配料清单 CSV</span>
            </button>

            <button
              type="button"
              onClick={() => exportProjectJson(grid, boardSize, completedIndices)}
              className="flex h-9 items-center justify-center gap-2 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              <FileCode size={15} aria-hidden="true" />
              <span>保存 JSON 工程</span>
            </button>
          </div>

          <div className="border-t border-zinc-200 pt-3 dark:border-zinc-800">
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleImportFile(file);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex h-8 w-full items-center justify-center gap-1.5 rounded-md border border-dashed border-zinc-300 text-xs font-medium text-zinc-600 transition hover:border-zinc-400 hover:text-zinc-900 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-zinc-600 dark:hover:text-zinc-200"
            >
              <FolderOpen size={15} aria-hidden="true" />
              <span>导入已保存的 .json 工程文件</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
