import { MAX_BOSS_STARS } from '../../engine/config';
import { Star } from '../shared/icons';

interface BossStarsProps {
  stars: number;
  className: string; // Size of one star
}

/** Rank reached against a boss, as three stars. */
export function BossStars({ stars, className }: BossStarsProps) {
  return (
    <span
      role="img"
      aria-label={`${stars} étoile${stars > 1 ? 's' : ''} sur ${MAX_BOSS_STARS}`}
      className="inline-flex items-center gap-0.5"
    >
      {Array.from({ length: MAX_BOSS_STARS }, (_, i) => (
        <Star key={i} className={`${className} ${i < stars ? 'text-[#ffc42e]' : 'text-black/25'}`} />
      ))}
    </span>
  );
}
