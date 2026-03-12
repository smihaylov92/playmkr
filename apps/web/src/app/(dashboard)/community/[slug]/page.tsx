'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { getUserIdFromToken } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SportBadge } from '@/components/ui/sport-badge';
import { MemberList } from '@/components/communities/member-list';
import { InviteButton } from '@/components/communities/invite-button';
import { EditCommunityModal } from '@/components/communities/edit-community-modal';
import { DeleteCommunityDialog } from '@/components/communities/delete-community-dialog';
import { SPORT_EMOJI, SPORT_LABELS } from '@playmkr/shared';
import type { CommunityRole, Sport } from '@playmkr/shared';

interface CommunityData {
  id: string;
  name: string;
  slug: string;
  sport: Sport | null;
  description: string | null;
  _count: { memberships: number };
  memberships: Array<{
    id: string;
    role: CommunityRole;
    joinedAt: string;
    user: { id: string; name: string; avatarUrl: string | null };
  }>;
  upcomingGames: Array<{
    id: string;
    slug: string;
    sport: string;
    status: string;
    startsAt: string;
    maxPlayers: number;
    confirmedCount: number;
    venue: { id: string; name: string; address: string; surfaceType: string | null };
    organizer: { id: string; name: string; avatarUrl: string | null };
  }>;
}

export default function CommunityDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const [community, setCommunity] = useState<CommunityData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showEdit, setShowEdit] = useState(false);
  const [showDelete, setShowDelete] = useState(false);

  const currentUserId = getUserIdFromToken();

  useEffect(() => {
    apiFetch<CommunityData>(`/communities/${params.slug}`)
      .then(setCommunity)
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, [params.slug]);

  if (loading) {
    return <div className="flex justify-center py-20"><p className="text-gray-400">Loading...</p></div>;
  }

  if (error || !community) {
    return (
      <div className="flex justify-center py-20">
        <p className="text-red-400">{error || 'Community not found'}</p>
      </div>
    );
  }

  const currentMembership = community.memberships.find(
    (m) => m.user.id === currentUserId,
  );
  const currentRole = currentMembership?.role ?? null;
  const isOwnerOrAdmin = currentRole === 'OWNER' || currentRole === 'ADMIN';
  const isOwner = currentRole === 'OWNER';

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold">{community.name}</h1>
          <div className="flex items-center gap-3 text-gray-400">
            {community.sport ? <SportBadge sport={community.sport} /> : null}
            <span>{community._count.memberships} members</span>
          </div>
          {community.description ? (
            <p className="text-gray-400 max-w-lg">{community.description}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {isOwnerOrAdmin ? (
            <Link href={`/create/game?community=${community.slug}`}>
              <Button variant="primary" data-testid="create-game-btn">
                Create Game
              </Button>
            </Link>
          ) : null}
          {isOwnerOrAdmin ? <InviteButton slug={community.slug} /> : null}
          {isOwnerOrAdmin ? (
            <button
              onClick={() => setShowEdit(true)}
              className="rounded-lg border border-gray-700 px-3 py-2 text-sm text-gray-300 hover:bg-gray-800 transition-colors"
            >
              Edit
            </button>
          ) : null}
          {isOwner ? (
            <button
              onClick={() => setShowDelete(true)}
              className="rounded-lg border border-red-900/50 px-3 py-2 text-sm text-red-400 hover:bg-red-900/20 transition-colors"
            >
              Delete
            </button>
          ) : null}
        </div>
      </div>

      <Card>
        <h2 className="text-lg font-semibold mb-4">Members</h2>
        <MemberList members={community.memberships} />
      </Card>

      <div data-testid="upcoming-games">
        <h2 className="text-lg font-semibold text-gray-100 mb-4">Upcoming Games</h2>
        {community.upcomingGames.length === 0 ? (
          <p className="text-gray-400">No upcoming games</p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {community.upcomingGames.map((game) => {
              const startsAt = new Date(game.startsAt);
              const dateStr = startsAt.toLocaleDateString('en-US', {
                weekday: 'short',
                month: 'short',
                day: 'numeric',
              });
              const timeStr = startsAt.toLocaleTimeString('en-US', {
                hour: 'numeric',
                minute: '2-digit',
              });

              const sportEmoji = SPORT_EMOJI[game.sport as Sport] || '🏃';
              const sportLabel = SPORT_LABELS[game.sport as Sport] || game.sport;

              const statusColor = game.status === 'FULL' ? 'bg-amber-900/30 text-amber-400' : 'bg-green-900/30 text-green-400';

              return (
                <Link key={game.id} href={`/game/${game.slug}`}>
                  <Card
                    className="hover:border-gray-700 transition-colors cursor-pointer"
                    data-testid="game-card"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-lg">
                          {sportEmoji} {sportLabel}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColor}`}
                        >
                          {game.status}
                        </span>
                      </div>
                      <div className="space-y-1 text-sm text-gray-400">
                        <p>
                          {dateStr} at {timeStr}
                        </p>
                        <p>{game.venue.name}</p>
                        <p className="text-gray-300 font-medium">
                          {game.confirmedCount}/{game.maxPlayers} players
                        </p>
                      </div>
                    </div>
                  </Card>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {showEdit ? (
        <EditCommunityModal
          community={community}
          onClose={() => setShowEdit(false)}
          onSaved={(updated) => {
            setCommunity((prev) => (prev ? { ...prev, ...updated } : prev));
            setShowEdit(false);
          }}
        />
      ) : null}

      {showDelete ? (
        <DeleteCommunityDialog
          slug={community.slug}
          name={community.name}
          onClose={() => setShowDelete(false)}
          onDeleted={() => router.push('/my-communities')}
        />
      ) : null}
    </div>
  );
}
