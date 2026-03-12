import { z } from 'zod';
import { SPORTS } from '../constants';

const SKILL_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'MIXED'] as const;
const GAME_VISIBILITIES = ['COMMUNITY_ONLY', 'PUBLIC'] as const;

export const createGameSchema = z
  .object({
    sport: z.enum(SPORTS),
    communityId: z.string().min(1).optional(),
    venueId: z.string().min(1),
    startsAt: z.string().datetime({ message: 'Must be a valid ISO 8601 datetime' }),
    endsAt: z.string().datetime({ message: 'Must be a valid ISO 8601 datetime' }).optional(),
    maxPlayers: z.number().int().min(2).max(100),
    minPlayers: z.number().int().min(2).max(100).optional(),
    skillLevel: z.enum(SKILL_LEVELS).optional(),
    notes: z.string().max(1000).optional(),
    visibility: z.enum(GAME_VISIBILITIES).default('COMMUNITY_ONLY'),
    preConfirmUserIds: z.array(z.string().min(1)).default([]),
    includeOrganizer: z.boolean().default(true),
  })
  .refine((data) => !data.minPlayers || data.minPlayers <= data.maxPlayers, {
    message: 'minPlayers cannot exceed maxPlayers',
    path: ['minPlayers'],
  })
  .refine((data) => !data.endsAt || new Date(data.endsAt) > new Date(data.startsAt), {
    message: 'endsAt must be after startsAt',
    path: ['endsAt'],
  })
  .refine((data) => data.visibility !== 'COMMUNITY_ONLY' || data.communityId, {
    message: 'communityId is required for community-only games',
    path: ['communityId'],
  });

export type CreateGameInput = z.infer<typeof createGameSchema>;
