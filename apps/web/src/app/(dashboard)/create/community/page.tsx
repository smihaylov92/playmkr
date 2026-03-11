import { CreateCommunityForm } from '@/components/communities/create-community-form';

export default function CreateCommunityPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Create a Community</h1>
      <CreateCommunityForm />
    </div>
  );
}
