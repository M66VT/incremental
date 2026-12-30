/** Camera of the arena: closes in on what matters, then returns. Zoom 1 leaves the picture as it is. */
import type { Point } from '../../engine/bossFight';

const EASE = 7;
const CENTER_PULL = 0.5; // How far what is looked at slides towards the middle of the screen

export class ArenaCamera {
  private zoom = 1;
  private x = 0;
  private y = 0;

  public reset(): void {
    this.zoom = 1;
    this.x = 0;
    this.y = 0;
  }

  /** `focus` in pixels, before any zoom. The edges of the arena never enter the screen. */
  public step(focus: Point, zoom: number, width: number, height: number, dt: number): void {
    const place = (at: number, size: number) => {
      const wanted = at + (size / 2 - at) * CENTER_PULL - at * zoom;
      return Math.max(size - size * zoom, Math.min(0, wanted));
    };
    const ease = Math.min(1, dt * EASE);
    this.zoom += (zoom - this.zoom) * ease;
    this.x += (place(focus.x, width) - this.x) * ease;
    this.y += (place(focus.y, height) - this.y) * ease;
  }

  public apply(ctx: CanvasRenderingContext2D): void {
    ctx.translate(this.x, this.y);
    ctx.scale(this.zoom, this.zoom);
  }

  /** From the screen to the arena in pixels: what the thumb really touches. */
  public unproject(at: Point): Point {
    return { x: (at.x - this.x) / this.zoom, y: (at.y - this.y) / this.zoom };
  }
}
