'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { apiFetch } from '@/lib/api';

export function InviteButton({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleInvite() {
    setLoading(true);
    setError('');

    try {
      const result = await apiFetch<{ inviteUrl: string }>(
        `/communities/${slug}/invite`,
        { method: 'POST' },
      );
      await navigator.clipboard.writeText(result.inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate invite');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <Button variant="secondary" onClick={handleInvite} isLoading={loading}>
        {copied ? 'Link Copied!' : 'Invite Members'}
      </Button>
      {error ? <p className="mt-1 text-sm text-red-400">{error}</p> : null}
    </div>
  );
}
