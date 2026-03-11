'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { isAuthenticated, clearToken } from '@/lib/auth';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();

  useEffect(() => {
    if (!isAuthenticated()) {
      router.push('/login');
    }
  }, [router]);

  return (
    <div className="min-h-screen">
      <header className="border-b border-gray-800 bg-gray-900/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4">
          <Link href="/my-communities" className="text-xl font-bold">
            PlayMkr
          </Link>
          <nav className="flex items-center gap-4">
            <Link
              href="/my-communities"
              className="text-sm text-gray-400 hover:text-white transition-colors"
            >
              My Communities
            </Link>
            <Link
              href="/create/community"
              className="text-sm text-gray-400 hover:text-white transition-colors"
            >
              Create
            </Link>
            <button
              onClick={() => {
                clearToken();
                router.push('/login');
              }}
              className="text-sm text-gray-500 hover:text-gray-300 transition-colors"
            >
              Sign out
            </button>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
