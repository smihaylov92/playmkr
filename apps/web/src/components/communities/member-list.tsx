import type { CommunityRole } from '@playmkr/shared';

interface Member {
  id: string;
  role: CommunityRole;
  joinedAt: string;
  user: { id: string; name: string; avatarUrl: string | null };
}

const roleBadge: Record<CommunityRole, string | null> = {
  OWNER: 'Owner',
  ADMIN: 'Admin',
  MEMBER: null,
};

export function MemberList({ members }: { members: Member[] }) {
  return (
    <ul className="divide-y divide-gray-800">
      {members.map((member) => (
        <li key={member.id} className="flex items-center justify-between py-3">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-gray-700 flex items-center justify-center text-sm font-medium">
              {member.user.name.charAt(0).toUpperCase()}
            </div>
            <span className="font-medium">{member.user.name}</span>
          </div>
          {roleBadge[member.role] ? (
            <span className="text-xs rounded-full bg-gray-800 px-2.5 py-0.5 text-gray-400">
              {roleBadge[member.role]}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}
