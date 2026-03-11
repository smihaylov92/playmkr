'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { apiFetch } from '@/lib/api';
import { SPORTS, SPORT_LABELS, type Sport } from '@playmkr/shared';

export function CreateCommunityForm() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [sport, setSport] = useState<Sport | ''>('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const body: Record<string, unknown> = { name };
      if (sport) body.sport = sport;
      if (description) body.description = description;

      const result = await apiFetch<{ slug: string }>('/communities', {
        method: 'POST',
        body: JSON.stringify(body),
      });
      router.push(`/community/${result.slug}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create community');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
      <Input
        label="Community Name"
        placeholder="Tuesday Football Crew"
        value={name}
        onChange={(e) => setName(e.target.value)}
        required
        error={error}
      />

      <div className="space-y-1.5">
        <label htmlFor="sport" className="block text-sm font-medium text-gray-300">
          Sport (optional)
        </label>
        <select
          id="sport"
          value={sport}
          onChange={(e) => setSport(e.target.value as Sport | '')}
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3.5 py-2.5 text-gray-100 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
        >
          <option value="">Multi-sport / None</option>
          {SPORTS.map((s) => (
            <option key={s} value={s}>
              {SPORT_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="description" className="block text-sm font-medium text-gray-300">
          Description (optional)
        </label>
        <textarea
          id="description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          maxLength={500}
          placeholder="What's this community about?"
          className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3.5 py-2.5 text-gray-100 placeholder-gray-500 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 resize-none"
        />
      </div>

      <Button type="submit" isLoading={loading} className="w-full">
        Create Community
      </Button>
    </form>
  );
}
