/** Picks the clearing of the boss region. */
import { BOSS_FIGHTS, type BossRegion } from '../../engine/config/bossFights';
import { drawGardenScenery } from './scenery/garden';
import { drawOrchardScenery } from './scenery/orchard';
import { drawPondScenery } from './scenery/pond';
import type { BossSceneryView } from './scenery/shared';
import { drawStormScenery } from './scenery/storm';
import { drawVineyardScenery } from './scenery/vineyard';

const REGION_SCENERY: Record<BossRegion, (ctx: CanvasRenderingContext2D, view: BossSceneryView) => void> = {
  orchard: drawOrchardScenery,
  garden: drawGardenScenery,
  vineyard: drawVineyardScenery,
  storm: drawStormScenery,
  pond: drawPondScenery,
};

export function drawBossScenery(ctx: CanvasRenderingContext2D, view: BossSceneryView): void {
  REGION_SCENERY[BOSS_FIGHTS[view.bossId].region](ctx, view);
}
