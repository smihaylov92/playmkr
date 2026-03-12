import { z } from 'zod';

export const createVenueSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(200),
  address: z.string().min(5, 'Address must be at least 5 characters').max(500),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  surfaceType: z.string().max(50).optional(),
  capacity: z.number().int().min(1).max(1000).optional(),
});

export type CreateVenueInput = z.infer<typeof createVenueSchema>;
