// ─── Sport & Game Enums ─────────────────────────────────

export const SPORTS = [
  'FOOTBALL',
  'BASKETBALL',
  'VOLLEYBALL',
  'PADEL',
  'TENNIS',
  'BADMINTON',
  'OTHER',
] as const;

export type Sport = (typeof SPORTS)[number];

export const SPORT_LABELS: Record<Sport, string> = {
  FOOTBALL: 'Football',
  BASKETBALL: 'Basketball',
  VOLLEYBALL: 'Volleyball',
  PADEL: 'Padel',
  TENNIS: 'Tennis',
  BADMINTON: 'Badminton',
  OTHER: 'Other',
};

export const SPORT_EMOJI: Record<Sport, string> = {
  FOOTBALL: '⚽',
  BASKETBALL: '🏀',
  VOLLEYBALL: '🏐',
  PADEL: '🎾',
  TENNIS: '🎾',
  BADMINTON: '🏸',
  OTHER: '🏃',
};

export type GameStatus = 'OPEN' | 'FULL' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
export type GameVisibility = 'COMMUNITY_ONLY' | 'PUBLIC';
export type AttendanceStatus = 'CONFIRMED' | 'PENDING_CONFIRMATION' | 'WAITLISTED' | 'DECLINED' | 'MAYBE';
export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'MIXED';
export type CommunityRole = 'OWNER' | 'ADMIN' | 'MEMBER';

// ─── Config Constants ───────────────────────────────────

export const DEFAULTS = {
  ESCALATE_HOURS: 24,
  MAX_PLAYERS: 20,
  MIN_PLAYERS: 4,
  MAX_PLUS_ONES: 2,
  SLUG_LENGTH: 8,
} as const;

export const LIMITS = {
  MAX_COMMUNITIES_OWNED: 3,
} as const;

// ─── Player Count Helpers ───────────────────────────────

export const SPORT_PLAYER_DEFAULTS: Record<Sport, { min: number; max: number; typical: number }> = {
  FOOTBALL: { min: 6, max: 22, typical: 14 },
  BASKETBALL: { min: 4, max: 10, typical: 10 },
  VOLLEYBALL: { min: 6, max: 12, typical: 12 },
  PADEL: { min: 4, max: 4, typical: 4 },
  TENNIS: { min: 2, max: 4, typical: 2 },
  BADMINTON: { min: 2, max: 4, typical: 4 },
  OTHER: { min: 2, max: 30, typical: 10 },
};
