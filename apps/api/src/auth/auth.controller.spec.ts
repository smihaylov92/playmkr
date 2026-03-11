import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let service: jest.Mocked<AuthService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            requestMagicLink: jest.fn(),
            verifyMagicLink: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get(AuthController);
    service = module.get(AuthService);
  });

  describe('requestMagicLink', () => {
    it('should delegate to service and return success message', async () => {
      const dto = { email: 'test@example.com' };
      service.requestMagicLink.mockResolvedValue(undefined);

      const result = await controller.requestMagicLink(dto);

      expect(service.requestMagicLink).toHaveBeenCalledWith('test@example.com');
      expect(result).toEqual({ message: 'Magic link sent' });
    });

    it('should handle uppercase email', async () => {
      const dto = { email: 'Test@EXAMPLE.COM' };
      service.requestMagicLink.mockResolvedValue(undefined);

      const result = await controller.requestMagicLink(dto);

      expect(service.requestMagicLink).toHaveBeenCalledWith('Test@EXAMPLE.COM');
      expect(result).toEqual({ message: 'Magic link sent' });
    });
  });

  describe('verify', () => {
    it('should delegate to service with token and return user and access token', async () => {
      const dto = { token: 'valid-token' };
      const expected = {
        accessToken: 'jwt-token',
        user: { id: 'user-1', email: 'test@example.com', name: 'Test User' },
      };
      service.verifyMagicLink.mockResolvedValue(expected as never);

      const result = await controller.verify(dto);

      expect(service.verifyMagicLink).toHaveBeenCalledWith('valid-token');
      expect(result).toEqual(expected);
    });

    it('should propagate errors from service', async () => {
      const dto = { token: 'invalid-token' };
      service.verifyMagicLink.mockRejectedValue(new Error('Invalid token'));

      await expect(controller.verify(dto)).rejects.toThrow('Invalid token');
    });
  });
});
