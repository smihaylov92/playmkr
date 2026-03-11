'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { apiFetch, ApiError } from '@/lib/api';
import { getToken, setToken } from '@/lib/auth';
import { SPORT_LABELS, SPORT_EMOJI, type Sport } from '@playmkr/shared';

interface CommunityInfo {
  name: string;
  sport: Sport;
  memberCount: number;
}

interface JoinResponse {
  accessToken: string;
  communitySlug: string;
  communityName: string;
}

export default function JoinCommunityPage() {
  const params = useParams();
  const router = useRouter();
  const inviteCode = params.inviteCode as string;

  const [communityInfo, setCommunityInfo] = useState<CommunityInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    // Check if user is already logged in
    const token = getToken();
    setIsAuthenticated(!!token);

    // Fetch community info
    async function fetchCommunityInfo() {
      try {
        const info = await apiFetch<CommunityInfo>(
          `/communities/join/${inviteCode}/info`,
        );
        setCommunityInfo(info);
      } catch (err) {
        if (err instanceof ApiError) {
          if (err.status === 404) {
            setError('Invalid or expired invite link');
          } else {
            setError(err.message);
          }
        } else {
          setError('Failed to load community information');
        }
      } finally {
        setLoading(false);
      }
    }

    fetchCommunityInfo();
  }, [inviteCode]);

  async function handleJoin(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setFormError('');
    setJoining(true);

    try {
      const body = isAuthenticated ? {} : { name, email };
      const response = await apiFetch<JoinResponse>(
        `/communities/join/${inviteCode}`,
        {
          method: 'POST',
          body: JSON.stringify(body),
        },
      );

      // Store the token if we got a new one (unauthenticated flow)
      if (response.accessToken) {
        setToken(response.accessToken);
      }

      // Redirect to the community page
      router.push(`/community/${response.communitySlug}`);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setFormError(
            'You are already a member of this community. Please sign in to continue.',
          );
        } else if (err.status === 404) {
          setFormError('Invalid or expired invite link');
        } else {
          setFormError(err.message);
        }
      } else {
        setFormError('Failed to join community. Please try again.');
      }
    } finally {
      setJoining(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-4">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-700 border-t-primary-600" />
      </main>
    );
  }

  if (error) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-4">
        <div className="w-full max-w-md space-y-6">
          <Card>
            <div className="text-center space-y-4">
              <div className="text-5xl">❌</div>
              <h1 className="text-2xl font-bold text-gray-100">Invite Not Valid</h1>
              <p className="text-gray-400">{error}</p>
              <Button
                variant="secondary"
                onClick={() => router.push('/')}
                className="w-full mt-4"
              >
                Go to Home
              </Button>
            </div>
          </Card>
        </div>
      </main>
    );
  }

  if (!communityInfo) {
    return null;
  }

  const sportLabel = SPORT_LABELS[communityInfo.sport];
  const sportEmoji = SPORT_EMOJI[communityInfo.sport];

  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <Card>
          <div className="space-y-6">
            {/* Community Info */}
            <div className="text-center space-y-4">
              <div className="text-6xl">{sportEmoji}</div>
              <div>
                <h1 className="text-2xl font-bold text-gray-100">
                  {communityInfo.name}
                </h1>
                <p className="text-gray-400 mt-1">{sportLabel}</p>
              </div>
              <div className="flex items-center justify-center gap-2 text-sm text-gray-500">
                <span>
                  {communityInfo.memberCount}{' '}
                  {communityInfo.memberCount === 1 ? 'member' : 'members'}
                </span>
              </div>
            </div>

            {/* Join Form or Button */}
            {isAuthenticated ? (
              // Authenticated users just need to click join
              <div className="space-y-4">
                <p className="text-center text-gray-400 text-sm">
                  You are signed in. Click below to join this community.
                </p>
                {formError && (
                  <div className="rounded-lg bg-red-900/20 border border-red-800 p-3">
                    <p className="text-sm text-red-400">{formError}</p>
                  </div>
                )}
                <Button
                  onClick={() => handleJoin()}
                  isLoading={joining}
                  className="w-full"
                >
                  Join Community
                </Button>
              </div>
            ) : (
              // Unauthenticated users need to provide name and email
              <form onSubmit={handleJoin} className="space-y-4">
                <div className="text-center">
                  <h2 className="text-lg font-semibold text-gray-200">
                    Join this community
                  </h2>
                  <p className="text-sm text-gray-400 mt-1">
                    Enter your details to get started
                  </p>
                </div>

                <Input
                  label="Name"
                  type="text"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />

                <Input
                  label="Email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                {formError && (
                  <div className="rounded-lg bg-red-900/20 border border-red-800 p-3">
                    <p className="text-sm text-red-400">{formError}</p>
                  </div>
                )}

                <Button type="submit" isLoading={joining} className="w-full">
                  Join Community
                </Button>
              </form>
            )}
          </div>
        </Card>

        <p className="text-center text-xs text-gray-500">
          By joining, you agree to receive notifications about games and community
          updates
        </p>
      </div>
    </main>
  );
}
