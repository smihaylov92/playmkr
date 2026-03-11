'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { getUserIdFromToken } from '@/lib/auth';
import { Card } from '@/components/ui/card';
import { SportBadge } from '@/components/ui/sport-badge';
import { MemberList } from '@/components/communities/member-list';
import { InviteButton } from '@/components/communities/invite-button';
import { EditCommunityModal } from '@/components/communities/edit-community-modal';
import { DeleteCommunityDialog } from '@/components/communities/delete-community-dialog';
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
