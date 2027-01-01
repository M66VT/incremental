/** Pearls spent once to open an upgrade of the Hive or the Mill, or the plans of a building. */
import { BEE_UPGRADE_ORDER, MILL_UPGRADE_ORDER, PEARL_LOCK_ORDER } from '../config';
import type { FieldEvent, GameState, PearlLockId } from '../types';
import { isBeeUpgradeOpen } from './bees';
import { isMillUpgradeUnlocked } from './mill';
import { canPayPearlLock, getPearlLockPrice } from './unlocks';
import { getWantedPlans } from './village';

/** Whether the player can see this lock, whatever the Pearls they own. */
function isPearlLockShown(state: GameState, id: PearlLockId): boolean {
  const bee = BEE_UPGRADE_ORDER.find((other) => other === id);
  if (bee) return isBeeUpgradeOpen(state, bee);
  const mill = MILL_UPGRADE_ORDER.find((other) => other === id);
  if (mill) return isMillUpgradeUnlocked(state, mill);
  return getWantedPlans(state).includes(id);
}

/** Everything that waits for Pearls now. */
export function getShownPearlLocks(state: GameState): PearlLockId[] {
  return PEARL_LOCK_ORDER.filter((id) => getPearlLockPrice(state, id) !== null && isPearlLockShown(state, id));
}

/** Opens it for good. Its levels are then sold as usual. */
export function openWithPearls(state: GameState, id: PearlLockId, events: FieldEvent[] = []): boolean {
  const price = getPearlLockPrice(state, id);
  if (price === null || !canPayPearlLock(state, id) || !isPearlLockShown(state, id)) return false;
  state.pearls -= price;
  state.pearlOpened.push(id);
  events.push({ kind: 'pearl_open', id });
  return true;
}
