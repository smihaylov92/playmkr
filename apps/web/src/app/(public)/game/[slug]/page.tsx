import type { Metadata } from 'next';
import { GameDetailView } from '@/components/games/game-detail-view';
import { SPORT_LABELS } from '@playmkr/shared';
import type { GameDetail } from '@playmkr/shared';

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001/api/v1';

interface PageProps {
  params: { slug: string };
}

async function fetchGame(slug: string): Promise<GameDetail | null> {
  try {
    const res = await fetch(`${API_BASE}/games/${slug}`, {
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const game = await fetchGame(params.slug);

  if (!game) {
    return { title: 'Game Not Found' };
  }

  const sportLabel = SPORT_LABELS[game.sport] ?? game.sport;
  const date = new Date(game.startsAt);
  const dateStr = date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  const timeStr = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  const spotsRemaining = game.maxPlayers - game.confirmedCount;

  const title = `${sportLabel} - ${dateStr} at ${timeStr}`;
  const description = `${game.venue.name} | ${game.confirmedCount}/${game.maxPlayers} players | ${spotsRemaining} spots left`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: 'website',
    },
  };
}

export default function GamePage({ params }: PageProps) {
  return <GameDetailView slug={params.slug} />;
}
