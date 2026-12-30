// 24x24 sprites of the four Hive bees. They all face left.

import type { BeeId } from '../../engine/types';
import { PixelPainter } from '../pixelPainter';

interface BeeCoat {
  shade: string;
  main: string;
  light: string;
  stripes: string;
  outline: string;
}

const COATS: Record<BeeId, BeeCoat> = {
  reaper: { shade: '#e8a825', main: '#ffd859', light: '#fff4b8', stripes: '#3b2414', outline: '#2a170f' },
  waterer: { shade: '#2590c4', main: '#4cc4f2', light: '#c9f4ff', stripes: '#1b4766', outline: '#12293b' },
  gleaner: { shade: '#4f9434', main: '#8ed657', light: '#e2ffb8', stripes: '#2c4a1c', outline: '#1a2c12' },
  queen: { shade: '#c06a12', main: '#ffb638', light: '#fff0b0', stripes: '#6b2a78', outline: '#2f1238' },
};

function paintWings(p: PixelPainter, y: number, rx: number, ry: number): void {
  p.ellipse(9.5, y, rx, ry, '#d9f2ff');
  p.ellipse(9.2, y - 0.5, rx - 1.2, ry - 1, '#ffffff');
  p.ellipse(14.5, y, rx, ry, '#c7e8fa');
  p.ellipse(14.2, y - 0.5, rx - 1.2, ry - 1, '#ffffff');
}

/** Long body tapering to the right, purple stripes, crown and ruff. */
function paintQueen(p: PixelPainter, coat: BeeCoat): void {
  paintWings(p, 8.5, 3.8, 3);
  p.ellipse(14, 14.5, 7, 3.6, coat.shade);
  p.ellipse(13.6, 13.8, 6.2, 2.6, coat.main);
  p.rect(20, 14, 2, 2, coat.shade);
  p.rect(12, 11, 2, 7, coat.stripes);
  p.rect(16, 12, 2, 6, coat.stripes);
  p.ellipse(9.6, 13, 1.6, 3.6, '#fff4e0'); // Ruff
  p.ellipse(6.2, 12.6, 3.2, 3.2, coat.shade);
  p.ellipse(6, 12.2, 2.6, 2.4, coat.main);
  p.px(5, 12, '#ffffff');
  p.px(5, 13, '#24140a');
  // Crown
  p.rect(3, 8, 6, 2, '#ffe25e');
  p.px(3, 7, '#ffe25e');
  p.px(6, 6, '#fff9c8');
  p.px(6, 7, '#ffe25e');
  p.px(8, 7, '#ffe25e');
  p.px(6, 8, '#ff5e8a');
}

export function bakeBee(id: BeeId): HTMLCanvasElement {
  const p = new PixelPainter(24, 24);
  const coat = COATS[id];
  if (id === 'queen') {
    paintQueen(p, coat);
    p.outline(coat.outline);
    return p.canvas;
  }
  paintWings(p, 8.5, 3.2, 2.4);
  // Plump fuzzy body
  p.ellipse(12, 13.5, 5.8, 4.2, coat.shade);
  p.ellipse(11.8, 12.6, 5.0, 3.0, coat.main);
  p.ellipse(11.0, 11.4, 3.2, 1.4, coat.light);
  p.rect(9, 10, 2, 7, coat.stripes);
  p.rect(13, 10, 2, 7, coat.stripes);
  // Eye & stinger
  p.px(7, 13, '#24140a');
  p.px(7, 12, '#ffffff');
  p.rect(18, 13, 2, 1, coat.stripes);
  if (id === 'gleaner') {
    // Straw hat, and a basket of gleaned crops hanging below
    p.rect(4, 9, 7, 1, '#d9a441');
    p.rect(6, 7, 4, 2, '#f2cd6b');
    p.px(9, 17, '#6b431f');
    p.px(15, 17, '#6b431f');
    p.rect(9, 18, 2, 1, '#ff7063');
    p.rect(11, 18, 2, 1, '#ffd859');
    p.rect(13, 18, 2, 1, '#a372eb');
    p.rect(8, 19, 8, 1, '#d9a15e');
    p.rect(9, 20, 6, 2, '#a3693a');
  }
  p.outline(coat.outline);
  return p.canvas;
}
