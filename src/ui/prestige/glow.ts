/** How the two sides of Amber’s Glow read: damage is multiplied, harvests only add up. */
import { formatDecimal } from '../../engine/format';

export const formatGlowDamage = (multiplier: number) => `×${formatDecimal(multiplier)}`;
export const formatGlowHarvest = (multiplier: number) => `+${Math.round((multiplier - 1) * 100)} %`;
