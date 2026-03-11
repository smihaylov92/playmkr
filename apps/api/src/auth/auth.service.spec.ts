import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { MagicLinkService } from './magic-link.service';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  let service: AuthService;
  let magicLinkService: jest.Mocked<MagicLinkService>;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: MagicLinkService,
          useValue: {
            generateToken: jest.fn(),
            getMagicLinkUrl: jest.fn(),
            validateToken: jest.fn(),
          },
        },
        {
          provide: UsersService,
          useValue: {
            findOrCreateByEmail: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(AuthService);
    magicLinkService = module.get(MagicLinkService);
    usersService = module.get(UsersService);
    jwtService = module.get(JwtService);
  });

  describe('requestMagicLink', () => {
    it('should generate a magic link token for the email', async () => {
      const email = 'test@example.com';
      const mockToken = 'eyJlbWFpbCI6InRlc3RAZXhhbXBsZS5jb20ifQ.signature';
      const mockUrl = 'http://localhost:3000/verify?token=eyJlbWFpbCI6InRlc3RAZXhhbXBsZS5jb20ifQ.signature';

      magicLinkService.generateToken.mockReturnValue(mockToken);
      magicLinkService.getMagicLinkUrl.mockReturnValue(mockUrl);

      await service.requestMagicLink(email);

      expect(magicLinkService.generateToken).toHaveBeenCalledWith(email);
      expect(magicLinkService.getMagicLinkUrl).toHaveBeenCalledWith(mockToken);
    });

    it('should work with uppercase email', async () => {
      const email = 'Test@EXAMPLE.COM';
      const mockToken = 'token';
      const mockUrl = 'http://localhost:3000/verify?token=token';

      magicLinkService.generateToken.mockReturnValue(mockToken);
      magicLinkService.getMagicLinkUrl.mockReturnValue(mockUrl);

      await service.requestMagicLink(email);

      expect(magicLinkService.generateToken).toHaveBeenCalledWith(email);
    });
  });

  describe('verifyMagicLink', () => {
    it('should throw UnauthorizedException for invalid token', async () => {
      const token = 'invalid-token';
      magicLinkService.validateToken.mockReturnValue(null);

      await expect(service.verifyMagicLink(token)).rejects.toThrow(UnauthorizedException);
      await expect(service.verifyMagicLink(token)).rejects.toThrow('Invalid or expired magic link');
    });

    it('should throw UnauthorizedException for expired token', async () => {
      const token = 'expired-token';
      magicLinkService.validateToken.mockReturnValue(null);

      await expect(service.verifyMagicLink(token)).rejects.toThrow(UnauthorizedException);
    });

    it('should find or create user and return access token for valid token', async () => {
      const token = 'valid-token';
      const email = 'test@example.com';
      const mockUser = { id: 'user-1', email, name: 'Test User' };
      const mockAccessToken = 'jwt-access-token';

      magicLinkService.validateToken.mockReturnValue(email);
      usersService.findOrCreateByEmail.mockResolvedValue(mockUser as never);
      jwtService.sign.mockReturnValue(mockAccessToken);

      const result = await service.verifyMagicLink(token);

      expect(magicLinkService.validateToken).toHaveBeenCalledWith(token);
      expect(usersService.findOrCreateByEmail).toHaveBeenCalledWith(email);
      expect(jwtService.sign).toHaveBeenCalledWith({
        sub: mockUser.id,
        email: mockUser.email,
      });
      expect(result).toEqual({
        accessToken: mockAccessToken,
        user: mockUser,
      });
    });

    it('should create new user if email not found', async () => {
      const token = 'valid-token';
      const email = 'newuser@example.com';
      const mockNewUser = { id: 'new-user-1', email, name: 'newuser' };
      const mockAccessToken = 'jwt-token';

      magicLinkService.validateToken.mockReturnValue(email);
      usersService.findOrCreateByEmail.mockResolvedValue(mockNewUser as never);
      jwtService.sign.mockReturnValue(mockAccessToken);

      const result = await service.verifyMagicLink(token);

      expect(usersService.findOrCreateByEmail).toHaveBeenCalledWith(email);
      expect(result.user).toEqual(mockNewUser);
      expect(result.accessToken).toBe(mockAccessToken);
    });

    it('should return existing user if email already exists', async () => {
      const token = 'valid-token';
      const email = 'existing@example.com';
      const mockExistingUser = { id: 'existing-user', email, name: 'Existing User' };
      const mockAccessToken = 'jwt-token';

      magicLinkService.validateToken.mockReturnValue(email);
      usersService.findOrCreateByEmail.mockResolvedValue(mockExistingUser as never);
      jwtService.sign.mockReturnValue(mockAccessToken);

      const result = await service.verifyMagicLink(token);

      expect(result.user).toEqual(mockExistingUser);
      expect(result.accessToken).toBe(mockAccessToken);
    });
  });
});
