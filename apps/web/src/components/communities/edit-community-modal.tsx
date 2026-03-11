'use client';

import { useEffect, useCallback, useState } from 'react';
import { apiFetch, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SPORTS, SPORT_LABELS } from '@playmkr/shared';
import type { Sport } from '@playmkr/shared';

interface EditCommunityModalProps {
  community: {
    slug: string;
    name: string;
    sport: Sport | null;
    description: string | null;
  };
  onClose: () => void;
  onSaved: (updated: { name: string; sport: Sport | null; description: string | null }) => void;
}

export function EditCommunityModal({ community, onClose, onSaved }: EditCommunityModalProps) {
  const [name, setName] = useState(community.name);
  const [sport, setSport] = useState<Sport | ''>(community.sport ?? '');
  const [description, setDescription] = useState(community.description ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    },
    [onClose, saving],
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      await apiFetch(`/communities/${community.slug}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: name.trim(),
          sport: sport || null,
          description: description.trim() || null,
        }),
      });
      onSaved({
        name: name.trim(),
        sport: sport || null,
        description: description.trim() || null,
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to update');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-community-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl border border-gray-800 bg-gray-900 p-6 space-y-4">
        <h2 id="edit-community-title" className="text-xl font-semibold">Edit Community</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            minLength={2}
            maxLength={100}
          />
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-300">Sport</label>
            <select
              value={sport}
              onChange={(e) => setSport(e.target.value as Sport | '')}
              className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3.5 py-2.5 text-gray-100 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            >
              <option value="">None</option>
              {SPORTS.map((s) => (
                <option key={s} value={s}>{SPORT_LABELS[s]}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-gray-300">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={500}
              rows={3}
              className="w-full rounded-lg border border-gray-700 bg-gray-900 px-3.5 py-2.5 text-gray-100 placeholder-gray-500 focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            />
          </div>
          {error ? <p className="text-sm text-red-400">{error}</p> : null}
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
