import { createElement, type CSSProperties } from 'react';
import { Flower2, Leaf, Snowflake, Sun } from 'lucide-react';
import { CROPS, GOODS } from '../../engine/config';
import type { CalendarSeasonId, CropId, GoodId, ResourceId } from '../../engine/types';

export const ZONE_TIER_LABELS = ['1 case', 'Croix', '3×3', '4×4'] as const;

export const SHORT_CROP_LABEL: Record<CropId, string> = {
  wheat: 'Épi',
  apple: 'Pomme',
  berry: 'Mûre',
  pumpkin: 'Courge',
  lavender: 'Lavande',
  starflower: 'Lys',
};

export function getResourceMeta(id: ResourceId): { name: string; color: string } {
  if (id in CROPS) {
    const c = CROPS[id as CropId];
    return { name: c.name, color: c.color };
  }
  const g = GOODS[id as GoodId];
  return { name: g.name, color: g.color };
}

interface SeasonGlyphProps {
  id: CalendarSeasonId;
  className?: string;
  style?: CSSProperties;
  'aria-hidden'?: boolean | 'true' | 'false';
}

export function SeasonGlyph({
  id,
  className = 'w-4 h-4',
  style,
  'aria-hidden': ariaHidden,
}: SeasonGlyphProps) {
  const Icon =
    id === 'spring'
      ? Flower2
      : id === 'summer'
        ? Sun
        : id === 'autumn'
          ? Leaf
          : Snowflake;
  return createElement(Icon, { className, style, 'aria-hidden': ariaHidden });
}
