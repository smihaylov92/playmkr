import { SPORT_LABELS, SPORT_EMOJI, type Sport } from '@playmkr/shared';

interface SportBadgeProps {
  sport: Sport;
}

export function SportBadge({ sport }: SportBadgeProps) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-gray-800 px-2.5 py-0.5 text-sm text-gray-300">
      {SPORT_EMOJI[sport]} {SPORT_LABELS[sport]}
    </span>
  );
}
