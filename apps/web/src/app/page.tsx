import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4">
      <div className="text-center space-y-6 max-w-2xl">
        <h1 className="text-5xl font-bold tracking-tight">
          Pickup Game
        </h1>
        <p className="text-xl text-gray-400">
          Organize casual pickup sports games with your crew.
          Create communities, schedule games, and get playing.
        </p>
        <div className="flex gap-4 justify-center pt-4">
          <Link
            href="/login"
            className="rounded-lg bg-primary-600 px-6 py-3 font-semibold text-white hover:bg-primary-700 transition-colors"
          >
            Get Started
          </Link>
        </div>
      </div>
    </main>
  );
}
