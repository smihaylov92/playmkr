import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { MagicLinkService } from './magic-link.service';

describe('MagicLinkService', () => {
  let service: MagicLinkService;
  let configService: jest.Mocked<ConfigService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MagicLinkService,
        {
          provide: ConfigService,
          useValue: {
            getOrThrow: jest.fn().mockReturnValue('test-secret-key'),
            get: jest.fn().mockReturnValue('http://localhost:3000'),
          },
        },
      ],
    }).compile();

    service = module.get(MagicLinkService);
    configService = module.get(ConfigService);
  });

  describe('generateToken', () => {
    it('should generate a valid token with email and expiration', () => {
      const email = 'test@example.com';
      const token = service.generateToken(email);

      expect(token).toBeDefined();
      expect(typeof token).toBe('string');
      expect(token).toContain('.');

      const [data, signature] = token.split('.');
      expect(data).toBeDefined();
      expect(signature).toBeDefined();
    });

    it('should generate different tokens for same email at different times', async () => {
      const email = 'test@example.com';
      const token1 = service.generateToken(email);

      // Wait 10ms to ensure different timestamp
      await new Promise(resolve => setTimeout(resolve, 10));

      const token2 = service.generateToken(email);
      expect(token1).not.toBe(token2);
    });

    it('should encode email in base64url format', () => {
      const email = 'test@example.com';
      const token = service.generateToken(email);
      const [data] = token.split('.');

      // Should be valid base64url (no /, +, or =)
      expect(data).not.toMatch(/[\/\+=]/);
    });
  });

  describe('validateToken', () => {
    it('should validate a valid token and return email', () => {
      const email = 'test@example.com';
      const token = service.generateToken(email);

      const result = service.validateToken(token);

      expect(result).toBe(email);
    });

    it('should return null for malformed token', () => {
      const result = service.validateToken('not-a-valid-token');
      expect(result).toBeNull();
    });

    it('should return null for token with invalid signature', () => {
      const email = 'test@example.com';
      const token = service.generateToken(email);
      const [data, validSignature] = token.split('.');
      // Create an invalid signature of the same length
      const invalidSignature = 'a'.repeat(validSignature.length);
      const tamperedToken = `${data}.${invalidSignature}`;

      const result = service.validateToken(tamperedToken);
      expect(result).toBeNull();
    });

    it('should return null for token without signature', () => {
      const result = service.validateToken('data-without-signature');
      expect(result).toBeNull();
    });

    it('should return null for expired token', () => {
      // Create a token that's already expired
      const email = 'test@example.com';
      const expiredPayload = {
        email,
        expiresAt: Date.now() - 1000, // Expired 1 second ago
      };
      const data = Buffer.from(JSON.stringify(expiredPayload)).toString('base64url');

      // We need to manually sign it with the secret
      const crypto = require('crypto');
      const secret = 'test-secret-key';
      const signature = crypto
        .createHmac('sha256', secret)
        .update(data)
        .digest('base64url');
      const expiredToken = `${data}.${signature}`;

      const result = service.validateToken(expiredToken);
      expect(result).toBeNull();
    });

    it('should reject reused tokens (single-use)', () => {
      const email = 'test@example.com';
      const token = service.generateToken(email);

      // First validation should succeed
      const result1 = service.validateToken(token);
      expect(result1).toBe(email);

      // Second validation should fail (token already used)
      const result2 = service.validateToken(token);
      expect(result2).toBeNull();
    });

    it('should return null for invalid JSON in payload', () => {
      const invalidData = Buffer.from('not-valid-json').toString('base64url');
      const crypto = require('crypto');
      const secret = 'test-secret-key';
      const signature = crypto
        .createHmac('sha256', secret)
        .update(invalidData)
        .digest('base64url');
      const invalidToken = `${invalidData}.${signature}`;

      const result = service.validateToken(invalidToken);
      expect(result).toBeNull();
    });
  });

  describe('getMagicLinkUrl', () => {
    it('should construct correct URL with token', () => {
      const token = 'test-token';
      const url = service.getMagicLinkUrl(token);

      expect(url).toBe('http://localhost:3000/verify?token=test-token');
    });

    it('should use APP_URL from config', () => {
      configService.get.mockReturnValue('https://example.com');

      // Create a new instance to pick up the config change
      const newService = new MagicLinkService(configService as any);
      const token = 'test-token';
      const url = newService.getMagicLinkUrl(token);

      expect(url).toBe('https://example.com/verify?token=test-token');
    });
  });

  describe('token expiration', () => {
    it('should generate token that expires in 15 minutes', () => {
      const email = 'test@example.com';
      const token = service.generateToken(email);
      const [data] = token.split('.');

      const payload = JSON.parse(Buffer.from(data, 'base64url').toString());
      const expectedExpiration = Date.now() + 15 * 60 * 1000;

      // Allow 1 second margin for test execution time
      expect(payload.expiresAt).toBeGreaterThan(Date.now());
      expect(payload.expiresAt).toBeLessThanOrEqual(expectedExpiration + 1000);
    });
  });
});
