'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { SportBadge } from '@/components/ui/sport-badge';
import type { Sport } from '@playmkr/shared';

interface CommunityListItem {
  id: string;
  name: string;
  slug: string;
  sport: Sport | null;
  _count: { memberships: number };
}

export default function MyCommunitiesPage() {
  const [communities, setCommunities] = useState<CommunityListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch<CommunityListItem[]>('/communities/my')
      .then(setCommunities)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-gray-400">Loading communities...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My Communities</h1>
        <Link href="/create/community">
          <Button>Create Community</Button>
        </Link>
      </div>

      {communities.length === 0 ? (
        <Card>
          <div className="text-center py-8 space-y-3">
            <p className="text-gray-400">You haven&apos;t joined any communities yet.</p>
            <Link href="/create/community">
              <Button variant="secondary">Create your first community</Button>
            </Link>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {communities.map((community) => (
            <Link key={community.id} href={`/community/${community.slug}`}>
              <Card className="hover:border-gray-700 transition-colors cursor-pointer">
                <div className="space-y-2">
                  <h3 className="text-lg font-semibold">{community.name}</h3>
                  <div className="flex items-center gap-3 text-sm text-gray-400">
                    {community.sport ? <SportBadge sport={community.sport} /> : null}
                    <span>{community._count.memberships} members</span>
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
