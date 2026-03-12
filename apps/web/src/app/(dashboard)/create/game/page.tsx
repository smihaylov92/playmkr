import { Suspense } from 'react';
import { CreateGameForm } from '@/components/games/create-game-form';

export default function CreateGamePage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Create a Game</h1>
      <Suspense
        fallback={
          <div className="max-w-lg space-y-4">
            <div className="h-10 w-full bg-gray-800 rounded-lg animate-pulse" />
            <div className="h-10 w-full bg-gray-800 rounded-lg animate-pulse" />
            <div className="h-10 w-full bg-gray-800 rounded-lg animate-pulse" />
          </div>
        }
      >
        <CreateGameForm />
      </Suspense>
    </div>
  );
}
