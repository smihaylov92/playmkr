'use client';

import { useEffect, useCallback, useState } from 'react';
import { apiFetch, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/button';

interface DeleteCommunityDialogProps {
  slug: string;
  name: string;
  onClose: () => void;
  onDeleted: () => void;
}

export function DeleteCommunityDialog({ slug, name, onClose, onDeleted }: DeleteCommunityDialogProps) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) onClose();
    },
    [onClose, deleting],
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  async function handleDelete() {
    setDeleting(true);
    setError('');

    try {
      await apiFetch(`/communities/${slug}`, { method: 'DELETE' });
      onDeleted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to delete');
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-community-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !deleting) onClose();
      }}
    >
      <div className="w-full max-w-sm rounded-xl border border-gray-800 bg-gray-900 p-6 space-y-4">
        <h2 id="delete-community-title" className="text-xl font-semibold text-red-400">Delete Community</h2>
        <p className="text-gray-300">
          Are you sure you want to delete <strong>{name}</strong>? This action cannot be undone.
          All members will be removed.
        </p>
        {error ? <p className="text-sm text-red-400">{error}</p> : null}
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            onClick={handleDelete}
            isLoading={deleting}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
