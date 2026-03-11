import { z } from 'zod';

export const requestMagicLinkSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export type RequestMagicLinkInput = z.infer<typeof requestMagicLinkSchema>;

export const verifyMagicLinkSchema = z.object({
  token: z.string().min(1, 'Token is required'),
});

export type VerifyMagicLinkInput = z.infer<typeof verifyMagicLinkSchema>;
