'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { apiFetch } from '@/lib/api';
import { setToken } from '@/lib/auth';

function VerifyContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState('');

  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setError('No token provided');
      return;
    }

    apiFetch<{ accessToken: string }>('/auth/verify', {
      method: 'POST',
      body: JSON.stringify({ token }),
    })
      .then((data) => {
        setToken(data.accessToken);
        router.push('/my-communities');
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Verification failed');
      });
  }, [searchParams, router]);

  if (error) {
    return (
      <div className="text-center space-y-3">
        <h1 className="text-2xl font-bold text-red-400">Verification Failed</h1>
        <p className="text-gray-400">{error}</p>
        <a href="/login" className="text-primary-500 hover:underline">
          Try again
        </a>
      </div>
    );
  }

  return (
    <div className="text-center space-y-3">
      <div className="h-8 w-8 mx-auto animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
      <p className="text-gray-400">Verifying your magic link...</p>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <Suspense
        fallback={
          <div className="text-center space-y-3">
            <div className="h-8 w-8 mx-auto animate-spin rounded-full border-2 border-primary-500 border-t-transparent" />
            <p className="text-gray-400">Loading...</p>
          </div>
        }
      >
        <VerifyContent />
      </Suspense>
    </main>
  );
}
