'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { SPORTS, SPORT_LABELS, SPORT_PLAYER_DEFAULTS, type Sport } from '@playmkr/shared';
import { apiFetch } from '@/lib/api';
import { getUserIdFromToken } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';

interface Community {
  id: string;
  slug: string;
  name: string;
  sport: Sport | null;
}

interface CommunityMember {
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  role: 'OWNER' | 'ADMIN' | 'MEMBER';
}

interface CommunityDetail {
  id: string;
  slug: string;
  name: string;
  sport: Sport | null;
  members: CommunityMember[];
}

export function CreateGameForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preSelectedCommunity = searchParams.get('community');
  const currentUserId = getUserIdFromToken();

  // State
  const [communities, setCommunities] = useState<Community[]>([]);
  const [communitySlug, setCommunitySlug] = useState(preSelectedCommunity ?? '');
  const [communityMembers, setCommunityMembers] = useState<CommunityMember[]>([]);
  const [sport, setSport] = useState<Sport | ''>('');
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [maxPlayers, setMaxPlayers] = useState(10);
  const [notes, setNotes] = useState('');
  const [preConfirmUserIds, setPreConfirmUserIds] = useState<Set<string>>(new Set());
  const [includeOrganizer, setIncludeOrganizer] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Fetch user's communities on mount
  useEffect(() => {
    async function fetchCommunities() {
      try {
        const result = await apiFetch<Community[]>('/communities/my');
        setCommunities(result);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load communities');
      }
    }
    void fetchCommunities();
  }, []);

  // Fetch community details when community is selected
  const sportAutoFilled = useRef(false);

  useEffect(() => {
    if (!communitySlug) {
      setCommunityMembers([]);
      sportAutoFilled.current = false;
      return;
    }

    async function fetchCommunityDetails() {
      try {
        const result = await apiFetch<CommunityDetail>(`/communities/${communitySlug}`);
        setCommunityMembers(result.members);

        // Auto-fill sport from community only once per community selection
        if (result.sport && !sportAutoFilled.current) {
          setSport(result.sport);
          sportAutoFilled.current = true;
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load community members');
      }
    }
    void fetchCommunityDetails();
  }, [communitySlug]);

  // Auto-fill max players when sport changes
  useEffect(() => {
    if (sport) {
      setMaxPlayers(SPORT_PLAYER_DEFAULTS[sport].typical);
    }
  }, [sport]);

  function togglePreConfirm(userId: string) {
    setPreConfirmUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) {
        next.delete(userId);
      } else {
        next.add(userId);
      }
      return next;
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Validation
      if (!communitySlug || !sport || !venueName || !venueAddress || !startsAt) {
        throw new Error('Please fill in all required fields');
      }

      const selectedCommunity = communities.find((c) => c.slug === communitySlug);
      if (!selectedCommunity) {
        throw new Error('Community not found');
      }

      // Step 1: Create venue
      const venue = await apiFetch<{ id: string }>('/venues', {
        method: 'POST',
        body: JSON.stringify({
          name: venueName,
          address: venueAddress,
        }),
      });

      // Step 2: Create game
      const gameBody = {
        sport,
        communityId: selectedCommunity.id,
        venueId: venue.id,
        startsAt: new Date(startsAt).toISOString(),
        maxPlayers,
        visibility: 'COMMUNITY_ONLY',
        preConfirmUserIds: Array.from(preConfirmUserIds),
        includeOrganizer,
        ...(notes && { notes }),
      };

      const game = await apiFetch<{ slug: string }>('/games', {
        method: 'POST',
        body: JSON.stringify(gameBody),
      });

      router.push(`/game/${game.slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create game');
    } finally {
      setLoading(false);
    }
  }

  // Filter out current user from members list
  const otherMembers = communityMembers.filter((m) => m.userId !== currentUserId);
  const preConfirmCount = preConfirmUserIds.size;

  // Set min datetime to now
  const now = new Date();
  const minDateTime = now.toISOString().slice(0, 16);

  return (
    <form onSubmit={handleSubmit} className="space-y-6 max-w-lg">
      {error ? <p className="text-sm text-red-400">{error}</p> : null}

      {/* Community Selection */}
      <div className="space-y-1.5">
        <label htmlFor="community" className="block text-sm font-medium text-gray-300">
          Community
        </label>
        <select
          id="community"
          value={communitySlug}
          onChange={(e) => setCommunitySlug(e.target.value)}
          required
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3.5 py-2.5 text-gray-100 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          data-testid="community-select"
        >
          <option value="">Select a community</option>
          {communities.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Sport Selection */}
      <div className="space-y-1.5">
        <label htmlFor="sport" className="block text-sm font-medium text-gray-300">
          Sport
        </label>
        <select
          id="sport"
          value={sport}
          onChange={(e) => setSport(e.target.value as Sport)}
          required
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3.5 py-2.5 text-gray-100 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          data-testid="sport-select"
        >
          <option value="">Select a sport</option>
          {SPORTS.map((s) => (
            <option key={s} value={s}>
              {SPORT_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      {/* Venue Name */}
      <Input
        label="Venue Name"
        placeholder="Main Street Sports Center"
        value={venueName}
        onChange={(e) => setVenueName(e.target.value)}
        required
        data-testid="venue-name"
      />

      {/* Venue Address */}
      <Input
        label="Venue Address"
        placeholder="123 Main St, City"
        value={venueAddress}
        onChange={(e) => setVenueAddress(e.target.value)}
        required
        data-testid="venue-address"
      />

      {/* Date & Time */}
      <div className="space-y-1.5">
        <label htmlFor="starts-at" className="block text-sm font-medium text-gray-300">
          Date & Time
        </label>
        <input
          type="datetime-local"
          id="starts-at"
          value={startsAt}
          onChange={(e) => setStartsAt(e.target.value)}
          min={minDateTime}
          required
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3.5 py-2.5 text-gray-100 placeholder-gray-500 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          data-testid="starts-at"
        />
      </div>

      {/* Max Players */}
      <Input
        label="Max Players"
        type="number"
        min={2}
        max={100}
        value={maxPlayers}
        onChange={(e) => setMaxPlayers(parseInt(e.target.value, 10))}
        required
        data-testid="max-players"
      />

      {/* Notes */}
      <div className="space-y-1.5">
        <label htmlFor="notes" className="block text-sm font-medium text-gray-300">
          Notes (optional)
        </label>
        <textarea
          id="notes"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          maxLength={1000}
          placeholder="Any additional information about the game"
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3.5 py-2.5 text-gray-100 placeholder-gray-500 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 resize-none"
          data-testid="game-notes"
        />
      </div>

      {/* Organizer Attendance */}
      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id="include-organizer"
          checked={includeOrganizer}
          onChange={(e) => setIncludeOrganizer(e.target.checked)}
          className="h-4 w-4 rounded border-gray-700 bg-gray-900 text-primary-600 focus:ring-2 focus:ring-primary-500 focus:ring-offset-0 accent-primary-600"
          data-testid="include-organizer"
        />
        <label htmlFor="include-organizer" className="text-sm font-medium text-gray-300">
          Include me as confirmed player
        </label>
      </div>

      {/* Pre-confirm Members */}
      {communitySlug && otherMembers.length > 0 ? (
        <Card className="space-y-4">
          <div>
            <h3 className="text-sm font-medium text-gray-100">Pre-confirm Members</h3>
            <p className="text-xs text-gray-400 mt-1">
              These members will be invited to the game
            </p>
          </div>

          <div className="divide-y divide-gray-800">
            {otherMembers.map((member) => (
              <label
                key={member.userId}
                className="flex items-center justify-between py-3 cursor-pointer hover:bg-gray-800/50 px-2 rounded"
              >
                <span className="text-sm text-gray-300">{member.user.name}</span>
                <input
                  type="checkbox"
                  checked={preConfirmUserIds.has(member.userId)}
                  onChange={() => togglePreConfirm(member.userId)}
                  className="h-4 w-4 rounded border-gray-700 bg-gray-900 text-primary-600 focus:ring-2 focus:ring-primary-500 focus:ring-offset-0 accent-primary-600"
                  data-testid="preconfirm-toggle"
                />
              </label>
            ))}
          </div>

          {preConfirmCount > 0 ? (
            <p className="text-xs text-gray-400">
              {preConfirmCount} {preConfirmCount === 1 ? 'member' : 'members'} selected
            </p>
          ) : null}
        </Card>
      ) : null}

      {/* Submit Button */}
      <Button type="submit" isLoading={loading} className="w-full" data-testid="submit-game">
        Create Game
      </Button>
    </form>
  );
}
