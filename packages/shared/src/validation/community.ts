import { z } from 'zod';
import { SPORTS } from '../constants';

export const createCommunitySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  sport: z.enum(SPORTS).optional(),
  description: z.string().max(500).optional(),
});

export type CreateCommunityInput = z.infer<typeof createCommunitySchema>;

export const updateCommunitySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100).optional(),
  sport: z.enum(SPORTS).nullable().optional(),
  description: z.string().max(500).nullable().optional(),
});

export type UpdateCommunityInput = z.infer<typeof updateCommunitySchema>;

export const joinCommunitySchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Invalid email address'),
});

export type JoinCommunityInput = z.infer<typeof joinCommunitySchema>;
