import { hexToRgb, rgbToLab } from '../color';
import type { BeadColor, BeadPalette, BrandId, RawBeadColor } from '../types';
import { ARTKAL_COLORS } from './artkal';
import { HAMA_COLORS } from './hama';
import { MARD_COLORS } from './mard';
import { PERLER_COLORS } from './perler';

function hydrateColors(raw: RawBeadColor[]): BeadColor[] {
  return raw.map((item) => {
    const rgb = hexToRgb(item.hex);
    return {
      ...item,
      hex: item.hex.toUpperCase(),
      rgb,
      lab: rgbToLab(rgb),
    };
  });
}

export const PALETTES: Record<BrandId, BeadPalette> = {
  mard: {
    id: 'mard',
    name: 'MARD 拼豆 (2.6mm / 5mm)',
    shortName: 'MARD',
    description: '国内主流拼豆品牌，包含 A-M 系列高饱和与莫兰迪色号',
    colors: hydrateColors(MARD_COLORS),
  },
  perler: {
    id: 'perler',
    name: 'Perler 经典色卡',
    shortName: 'Perler',
    description: '国际常用经典拼豆色卡，色阶饱满均衡',
    colors: hydrateColors(PERLER_COLORS),
  },
  artkal: {
    id: 'artkal',
    name: 'Artkal (S/C 系列)',
    shortName: 'Artkal',
    description: '高性价比兼容色卡，色彩过渡细腻丰富',
    colors: hydrateColors(ARTKAL_COLORS),
  },
  hama: {
    id: 'hama',
    name: 'Hama Midi 欧洲色卡',
    shortName: 'Hama',
    description: '欧洲经典拼豆品牌，柔和粉彩色系齐全',
    colors: hydrateColors(HAMA_COLORS),
  },
};

export const PALETTE_LIST: BeadPalette[] = [
  PALETTES.mard,
  PALETTES.perler,
  PALETTES.artkal,
  PALETTES.hama,
];

const COLOR_MAP_CACHE = new Map<BrandId, Map<string, BeadColor>>();

export function getPalette(brandId: BrandId): BeadPalette {
  return PALETTES[brandId];
}

export function getColorMap(brandId: BrandId): Map<string, BeadColor> {
  let map = COLOR_MAP_CACHE.get(brandId);
  if (!map) {
    map = new Map<string, BeadColor>();
    for (const c of PALETTES[brandId].colors) {
      map.set(c.code, c);
    }
    COLOR_MAP_CACHE.set(brandId, map);
  }
  return map;
}

export function getBeadColor(brandId: BrandId, code: string | null): BeadColor | null {
  if (!code) return null;
  return getColorMap(brandId).get(code) ?? null;
}
