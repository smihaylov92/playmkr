import {
  createCommunitySchema,
  updateCommunitySchema,
  joinCommunitySchema,
} from '@playmkr/shared';

describe('Community Validation Schemas', () => {
  describe('createCommunitySchema', () => {
    it('should accept valid input', () => {
      const result = createCommunitySchema.safeParse({
        name: 'Tuesday Football',
        sport: 'FOOTBALL',
        description: 'Weekly pickup game',
      });
      expect(result.success).toBe(true);
    });

    it('should accept minimal input (name only)', () => {
      const result = createCommunitySchema.safeParse({ name: 'My Group' });
      expect(result.success).toBe(true);
    });

    it('should reject name shorter than 2 characters', () => {
      const result = createCommunitySchema.safeParse({ name: 'A' });
      expect(result.success).toBe(false);
    });

    it('should reject name longer than 100 characters', () => {
      const result = createCommunitySchema.safeParse({ name: 'A'.repeat(101) });
      expect(result.success).toBe(false);
    });

    it('should reject invalid sport', () => {
      const result = createCommunitySchema.safeParse({
        name: 'Test',
        sport: 'CRICKET',
      });
      expect(result.success).toBe(false);
    });

    it('should accept all valid sports', () => {
      const sports = ['FOOTBALL', 'BASKETBALL', 'VOLLEYBALL', 'PADEL', 'TENNIS', 'BADMINTON', 'OTHER'];
      for (const sport of sports) {
        const result = createCommunitySchema.safeParse({ name: 'Test', sport });
        expect(result.success).toBe(true);
      }
    });

    it('should reject description longer than 500 characters', () => {
      const result = createCommunitySchema.safeParse({
        name: 'Test',
        description: 'A'.repeat(501),
      });
      expect(result.success).toBe(false);
    });
  });

  describe('updateCommunitySchema', () => {
    it('should accept partial updates', () => {
      const result = updateCommunitySchema.safeParse({ name: 'New Name' });
      expect(result.success).toBe(true);
    });

    it('should accept empty object (no changes)', () => {
      const result = updateCommunitySchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should accept null sport (clearing the value)', () => {
      const result = updateCommunitySchema.safeParse({ sport: null });
      expect(result.success).toBe(true);
    });

    it('should accept null description (clearing the value)', () => {
      const result = updateCommunitySchema.safeParse({ description: null });
      expect(result.success).toBe(true);
    });

    it('should reject name shorter than 2 characters', () => {
      const result = updateCommunitySchema.safeParse({ name: 'A' });
      expect(result.success).toBe(false);
    });
  });

  describe('joinCommunitySchema', () => {
    it('should accept valid name and email', () => {
      const result = joinCommunitySchema.safeParse({
        name: 'John Doe',
        email: 'john@example.com',
      });
      expect(result.success).toBe(true);
    });

    it('should reject empty name', () => {
      const result = joinCommunitySchema.safeParse({
        name: '',
        email: 'john@example.com',
      });
      expect(result.success).toBe(false);
    });

    it('should reject invalid email', () => {
      const result = joinCommunitySchema.safeParse({
        name: 'John',
        email: 'not-an-email',
      });
      expect(result.success).toBe(false);
    });

    it('should reject missing email', () => {
      const result = joinCommunitySchema.safeParse({ name: 'John' });
      expect(result.success).toBe(false);
    });

    it('should reject missing name', () => {
      const result = joinCommunitySchema.safeParse({ email: 'john@example.com' });
      expect(result.success).toBe(false);
    });

    it('should reject name longer than 100 characters', () => {
      const result = joinCommunitySchema.safeParse({
        name: 'A'.repeat(101),
        email: 'john@example.com',
      });
      expect(result.success).toBe(false);
    });
  });
});
