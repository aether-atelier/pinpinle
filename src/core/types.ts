export type BrandId = 'mard' | 'perler' | 'artkal' | 'hama';

export type DitherMode = 'none' | 'floyd-steinberg' | 'atkinson';

export type SamplingMode = 'area' | 'nearest';

export type ToolId = 'brush' | 'bucket' | 'eyedropper' | 'eraser' | 'pan';

export type BeadStyle = 'circle' | 'square';

export type AppMode = 'edit' | 'assist';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface LabColor {
  l: number;
  a: number;
  b: number;
}

export interface RawBeadColor {
  code: string;
  name: string;
  hex: string;
}

export interface BeadColor extends RawBeadColor {
  rgb: RgbColor;
  lab: LabColor;
}

export interface BeadPalette {
  id: BrandId;
  name: string;
  shortName: string;
  description: string;
  colors: BeadColor[];
}

export interface BeadGrid {
  width: number;
  height: number;
  brandId: BrandId;
  /** 行优先扁平数组，长度为 width * height；null 表示透明/空置 */
  cells: (string | null)[];
}

export interface ConversionOptions {
  width: number;
  height: number;
  brandId: BrandId;
  maxColors: number; // 0 表示不限制
  ditherMode: DitherMode;
  ditherStrength: number; // 0 - 1
  samplingMode: SamplingMode;
  brightness: number; // -50 .. 50
  contrast: number; // -50 .. 50
  saturation: number; // -50 .. 50
  removeBackground: boolean;
  bgTolerance: number; // 0 .. 80
}

export interface ColorStat {
  color: BeadColor;
  count: number;
  completedCount: number;
}

export interface ProjectFile {
  version: 1;
  app: 'BeadCraft';
  title: string;
  createdAt: string;
  boardSize: number;
  grid: BeadGrid;
  completedIndices?: number[];
}
