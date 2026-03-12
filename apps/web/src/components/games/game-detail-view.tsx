'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiFetch } from '@/lib/api';
import { getUserIdFromToken, isAuthenticated } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SportBadge } from '@/components/ui/sport-badge';
import { SPORT_EMOJI } from '@playmkr/shared';
import type { GameDetail, AttendanceInfo, AttendanceStatus } from '@playmkr/shared';

interface GameDetailViewProps {
  slug: string;
}

export function GameDetailView({ slug }: GameDetailViewProps) {
  const [game, setGame] = useState<GameDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const currentUserId = getUserIdFromToken();
  const isUserAuthenticated = isAuthenticated();

  useEffect(() => {
    apiFetch<GameDetail>(`/games/${slug}`)
      .then(setGame)
      .catch((err) => {
        if (err.status === 404) {
          setError('Game not found');
        } else if (err.status === 403) {
          setError('This is a private game');
        } else {
          setError(err instanceof Error ? err.message : 'Failed to load game');
        }
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const handleJoin = async () => {
    if (!game) return;
    setActionLoading(true);
    try {
      await apiFetch(`/games/${slug}/attend`, { method: 'POST' });
      // Refetch game data
      const updated = await apiFetch<GameDetail>(`/games/${slug}`);
      setGame(updated);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to join game');
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeave = async () => {
    if (!game) return;
    setActionLoading(true);
    try {
      await apiFetch(`/games/${slug}/attend`, { method: 'DELETE' });
      // Refetch game data
      const updated = await apiFetch<GameDetail>(`/games/${slug}`);
      setGame(updated);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to leave game');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemovePlayer = async (userId: string) => {
    if (!game) return;
    if (!confirm('Remove this player from the game?')) return;

    try {
      await apiFetch(`/games/${slug}/attend/${userId}`, { method: 'DELETE' });
      // Refetch game data
      const updated = await apiFetch<GameDetail>(`/games/${slug}`);
      setGame(updated);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Failed to remove player');
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2000);
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto space-y-4 animate-pulse">
        <div className="h-8 bg-gray-800 rounded w-3/4"></div>
        <div className="h-6 bg-gray-800 rounded w-1/2"></div>
        <Card>
          <div className="space-y-3">
            <div className="h-4 bg-gray-800 rounded w-full"></div>
            <div className="h-4 bg-gray-800 rounded w-5/6"></div>
            <div className="h-4 bg-gray-800 rounded w-4/6"></div>
          </div>
        </Card>
      </div>
    );
  }

  if (error || !game) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <p className="text-red-400 text-lg mb-4">{error || 'Game not found'}</p>
        <Button onClick={() => window.location.reload()} variant="secondary">
          Try again
        </Button>
      </div>
    );
  }

  const date = new Date(game.startsAt);
  const dateStr = date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
  const timeStr = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

  const spotsRemaining = game.maxPlayers - game.confirmedCount;
  const isFull = game.status === 'FULL';
  const isOrganizer = currentUserId === game.organizer.id;

  // Group attendances by status
  const confirmed = game.attendances.filter((a) => a.status === 'CONFIRMED');
  const pending = game.attendances.filter((a) => a.status === 'PENDING_CONFIRMATION');

  const statusColor = isFull ? 'bg-amber-900 text-amber-300' : 'bg-green-900 text-green-300';

  // Determine action button state
  const myAttendance = game.myAttendance;
  let actionButton: React.ReactNode = null;

  if (!isUserAuthenticated) {
    actionButton = (
      <Link href="/login" className="block">
        <Button className="w-full" variant="primary" data-testid="login-btn">
          Log in to join
        </Button>
      </Link>
    );
  } else if (!myAttendance && isFull) {
    actionButton = (
      <Button className="w-full" variant="secondary" disabled data-testid="full-btn">
        Game is Full
      </Button>
    );
  } else if (!myAttendance) {
    actionButton = (
      <Button
        className="w-full"
        variant="primary"
        onClick={handleJoin}
        isLoading={actionLoading}
        data-testid="join-btn"
      >
        I&apos;m in
      </Button>
    );
  } else if (myAttendance.status === 'PENDING_CONFIRMATION') {
    actionButton = (
      <div className="flex gap-2">
        <Button
          className="flex-1"
          variant="primary"
          onClick={handleJoin}
          isLoading={actionLoading}
          data-testid="accept-btn"
        >
          Accept
        </Button>
        <Button
          className="flex-1 border-red-900/50 text-red-400 hover:bg-red-900/20"
          variant="secondary"
          onClick={handleLeave}
          isLoading={actionLoading}
          data-testid="decline-btn"
        >
          Decline
        </Button>
      </div>
    );
  } else if (myAttendance.status === 'CONFIRMED' && !isOrganizer) {
    actionButton = (
      <Button
        className="w-full"
        variant="secondary"
        onClick={handleLeave}
        isLoading={actionLoading}
        data-testid="leave-btn"
      >
        Can&apos;t make it
      </Button>
    );
  } else if (myAttendance.status === 'DECLINED') {
    actionButton = (
      <Button
        className="w-full"
        variant="primary"
        onClick={handleJoin}
        isLoading={actionLoading}
        data-testid="join-btn"
      >
        I&apos;m in
      </Button>
    );
  }

  const mapsLink = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(game.venue.address)}`;

  return (
    <div className="max-w-2xl mx-auto pb-24" data-testid="game-detail">
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <SportBadge sport={game.sport} />
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusColor}`} data-testid="game-status">
              {game.status}
            </span>
          </div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            {SPORT_EMOJI[game.sport]} {game.sport}
          </h1>
        </div>

        {/* Game Info Card */}
        <Card>
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <span className="text-xl">📅</span>
              <div>
                <p className="text-gray-100 font-medium">{dateStr} at {timeStr}</p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="text-xl">📍</span>
              <div>
                <p className="text-gray-100 font-medium">{game.venue.name}</p>
                <a
                  href={mapsLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-gray-400 hover:text-primary-400 transition-colors"
                >
                  {game.venue.address}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <span className="text-xl">👤</span>
              <div>
                <p className="text-gray-400 text-sm">Organized by</p>
                <p className="text-gray-100 font-medium">{game.organizer.name}</p>
              </div>
            </div>

            {game.community ? (
              <div className="flex items-start gap-3">
                <span className="text-xl">🏘️</span>
                <div>
                  <p className="text-gray-400 text-sm">Community</p>
                  <Link href={`/community/${game.community.slug}`} className="text-primary-400 hover:text-primary-300 font-medium">
                    {game.community.name}
                  </Link>
                </div>
              </div>
            ) : null}

            {game.notes ? (
              <div className="flex items-start gap-3">
                <span className="text-xl">📝</span>
                <div>
                  <p className="text-gray-400 text-sm">Notes</p>
                  <p className="text-gray-100">{game.notes}</p>
                </div>
              </div>
            ) : null}
          </div>
        </Card>

        {/* Attendance Section */}
        <Card data-testid="attendance-list">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Players</h2>
              <p className="text-sm text-gray-400">
                {game.confirmedCount}/{game.maxPlayers} players · {spotsRemaining} spots left
              </p>
            </div>

            {confirmed.length > 0 ? (
              <div className="space-y-3">
                <p className="text-sm font-medium text-green-400">Confirmed</p>
                <div className="space-y-2">
                  {confirmed.map((attendance) => (
                    <AttendanceItem
                      key={attendance.id}
                      attendance={attendance}
                      color="green"
                      isOrganizer={isOrganizer}
                      currentUserId={currentUserId}
                      onRemove={handleRemovePlayer}
                    />
                  ))}
                </div>
              </div>
            ) : null}

            {pending.length > 0 ? (
              <div className="space-y-3">
                <p className="text-sm font-medium text-amber-400">Invited</p>
                <div className="space-y-2">
                  {pending.map((attendance) => (
                    <AttendanceItem
                      key={attendance.id}
                      attendance={attendance}
                      color="amber"
                      isOrganizer={isOrganizer}
                      currentUserId={currentUserId}
                      onRemove={handleRemovePlayer}
                      label="awaiting response"
                    />
                  ))}
                </div>
              </div>
            ) : null}

            {confirmed.length === 0 && pending.length === 0 ? (
              <p className="text-gray-400 text-center py-4">No players yet</p>
            ) : null}
          </div>
        </Card>

        {/* Copy Link Button */}
        <Button
          className="w-full"
          variant="secondary"
          onClick={handleCopyLink}
          data-testid="copy-game-link"
        >
          {copySuccess ? 'Copied!' : 'Copy Game Link'}
        </Button>
      </div>

      {/* Sticky Bottom Action Bar */}
      {actionButton ? (
        <div className="fixed bottom-0 left-0 right-0 bg-gray-950 border-t border-gray-800 p-4 md:hidden">
          {actionButton}
        </div>
      ) : null}

      {/* Desktop Action Button */}
      {actionButton ? (
        <div className="hidden md:block mt-6">
          {actionButton}
        </div>
      ) : null}
    </div>
  );
}

interface AttendanceItemProps {
  attendance: AttendanceInfo;
  color: 'green' | 'amber';
  isOrganizer: boolean;
  currentUserId: string | null;
  onRemove: (userId: string) => void;
  label?: string;
}

function AttendanceItem({ attendance, color, isOrganizer, currentUserId, onRemove, label }: AttendanceItemProps) {
  const dotColor = color === 'green' ? 'bg-green-500' : 'bg-amber-500';
  const initial = attendance.user.name.charAt(0).toUpperCase();
  const canRemove = isOrganizer && attendance.user.id !== currentUserId;

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className={`w-2 h-2 rounded-full ${dotColor}`}></div>
        <div className="w-8 h-8 rounded-full bg-gray-800 flex items-center justify-center text-sm font-medium">
          {initial}
        </div>
        <div>
          <p className="text-gray-100 font-medium">{attendance.user.name}</p>
          {label ? <p className="text-xs text-gray-500">{label}</p> : null}
        </div>
      </div>
      {canRemove ? (
        <button
          onClick={() => onRemove(attendance.user.id)}
          className="text-xs text-gray-500 hover:text-red-400 transition-colors"
          data-testid="remove-player"
        >
          Remove
        </button>
      ) : null}
    </div>
  );
}
