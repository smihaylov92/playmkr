import type {
  Sport,
  GameStatus,
  GameVisibility,
  AttendanceStatus,
  SkillLevel,
  CommunityRole,
} from '../constants';

// ─── User ───────────────────────────────────────────────

export interface UserSummary {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface UserProfile extends UserSummary {
  email: string | null;
  skillRatings: Record<Sport, number> | null;
  city: string | null;
  createdAt: string;
}

// ─── Community ──────────────────────────────────────────

export interface CommunitySummary {
  id: string;
  name: string;
  slug: string;
  sport: Sport | null;
  avatarUrl: string | null;
  memberCount: number;
}

export interface CommunityDetail extends CommunitySummary {
  description: string | null;
  autoEscalate: boolean;
  escalateHours: number;
  members: CommunityMemberInfo[];
  upcomingGames: GameSummary[];
  createdAt: string;
}

export interface CommunityMemberInfo {
  userId: string;
  user: UserSummary;
  role: CommunityRole;
  joinedAt: string;
}

export interface CommunityPublicInfo {
  name: string;
  sport: Sport | null;
  memberCount: number;
}

// ─── Venue ──────────────────────────────────────────────

export interface VenueSummary {
  id: string;
  name: string;
  address: string;
  surfaceType: string | null;
}

export interface VenueDetail extends VenueSummary {
  latitude: number | null;
  longitude: number | null;
  capacity: number | null;
  verified: boolean;
}

// ─── Game ───────────────────────────────────────────────

export interface GameSummary {
  id: string;
  slug: string;
  sport: Sport;
  status: GameStatus;
  visibility: GameVisibility;
  startsAt: string;
  maxPlayers: number;
  confirmedCount: number;
  venue: VenueSummary;
  organizer: UserSummary;
  community: CommunitySummary | null;
}

export interface GameDetail extends GameSummary {
  endsAt: string | null;
  minPlayers: number | null;
  skillLevel: SkillLevel | null;
  notes: string | null;
  isRecurring: boolean;
  escalatesAt: string | null;
  attendances: AttendanceInfo[];
  myAttendance: AttendanceInfo | null;
  teams: TeamInfo[];
  createdAt: string;
}

// ─── Attendance Response ───────────────────────────────

export interface AttendanceResponse {
  attendance: AttendanceInfo;
  confirmedCount: number;
  spotsRemaining: number;
}

// ─── Attendance ─────────────────────────────────────────

export interface AttendanceInfo {
  id: string;
  status: AttendanceStatus;
  isPreConfirmed: boolean;
  respondedAt: string | null;
  plusOnes: number;
  user: UserSummary;
  teamId: string | null;
}

// ─── Team ───────────────────────────────────────────────

export interface TeamInfo {
  id: string;
  name: string;
  color: string | null;
  players: AttendanceInfo[];
}

// ─── WebSocket Events ───────────────────────────────────

export interface WsAttendanceUpdate {
  gameId: string;
  attendance: AttendanceInfo;
  confirmedCount: number;
  spotsRemaining: number;
}

export interface WsGameUpdate {
  gameId: string;
  status: GameStatus;
  visibility: GameVisibility;
}
