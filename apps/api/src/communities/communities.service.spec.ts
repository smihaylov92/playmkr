import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { CommunitiesService } from './communities.service';
import { CommunitiesRepository } from './communities.repository';
import { UsersService } from '../users/users.service';

describe('CommunitiesService', () => {
  let service: CommunitiesService;
  let repository: jest.Mocked<CommunitiesRepository>;
  let usersService: jest.Mocked<UsersService>;
  let jwtService: jest.Mocked<JwtService>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CommunitiesService,
        {
          provide: CommunitiesRepository,
          useValue: {
            create: jest.fn(),
            findBySlug: jest.fn(),
            findByInviteCode: jest.fn(),
            findUserCommunities: jest.fn(),
            addMember: jest.fn(),
            isMember: jest.fn(),
            getMemberRole: jest.fn(),
            updateInviteCode: jest.fn(),
            countUserOwnedCommunities: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
            hasGames: jest.fn(),
          },
        },
        {
          provide: UsersService,
          useValue: {
            findByEmail: jest.fn(),
            createUser: jest.fn(),
          },
        },
        {
          provide: JwtService,
          useValue: {
            sign: jest.fn().mockReturnValue('mock-jwt-token'),
          },
        },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockReturnValue('http://localhost:3000'),
            getOrThrow: jest.fn().mockReturnValue('test-secret'),
          },
        },
      ],
    }).compile();

    service = module.get(CommunitiesService);
    repository = module.get(CommunitiesRepository);
    usersService = module.get(UsersService);
    jwtService = module.get(JwtService);
  });

  describe('create', () => {
    it('should create a community with a slug', async () => {
      repository.countUserOwnedCommunities.mockResolvedValue(0);
      repository.create.mockResolvedValue({
        id: '1',
        name: 'Tuesday Football',
        slug: 'tuesday-football-abc12345',
      } as never);

      const dto = { name: 'Tuesday Football', sport: 'FOOTBALL' as const };
      const result = await service.create('user-1', dto);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Tuesday Football',
          slug: expect.stringContaining('tuesday-football'),
          sport: 'FOOTBALL',
          ownerId: 'user-1',
        }),
      );
      expect(result).toBeDefined();
    });

    it('should throw BadRequestException when ownership limit reached', async () => {
      repository.countUserOwnedCommunities.mockResolvedValue(3);

      const dto = { name: 'Too Many' };
      await expect(service.create('user-1', dto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('findBySlug', () => {
    it('should throw NotFoundException if not found', async () => {
      repository.findBySlug.mockResolvedValue(null);
      await expect(service.findBySlug('nonexistent')).rejects.toThrow(NotFoundException);
    });
  });

  describe('generateInviteLink', () => {
    it('should throw ForbiddenException if user is not owner/admin', async () => {
      repository.findBySlug.mockResolvedValue({
        id: '1', name: 'Test', slug: 'test', inviteCode: null,
        memberships: [], _count: { memberships: 1 },
      } as never);
      repository.getMemberRole.mockResolvedValue('MEMBER');

      await expect(service.generateInviteLink('test', 'user-1')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should generate invite link for owner', async () => {
      repository.findBySlug.mockResolvedValue({
        id: '1', name: 'Test', slug: 'test', inviteCode: null,
        memberships: [], _count: { memberships: 1 },
      } as never);
      repository.getMemberRole.mockResolvedValue('OWNER');
      repository.updateInviteCode.mockResolvedValue({} as never);

      const result = await service.generateInviteLink('test', 'user-1');
      expect(result.inviteCode).toBeDefined();
      expect(result.inviteUrl).toContain('/communities/join/');
    });
  });

  describe('getInviteInfo', () => {
    it('should throw NotFoundException for invalid invite code', async () => {
      repository.findByInviteCode.mockResolvedValue(null);
      await expect(service.getInviteInfo('bad-code')).rejects.toThrow(NotFoundException);
    });

    it('should return public info for valid invite code', async () => {
      repository.findByInviteCode.mockResolvedValue({
        id: '1', name: 'Test Community', slug: 'test', sport: 'FOOTBALL',
        _count: { memberships: 5 },
      } as never);

      const result = await service.getInviteInfo('valid-code');
      expect(result).toEqual({
        name: 'Test Community',
        sport: 'FOOTBALL',
        memberCount: 5,
      });
    });
  });

  describe('joinByInviteCode', () => {
    const joinDto = { name: 'John', email: 'john@example.com' };

    it('should throw NotFoundException for invalid code', async () => {
      repository.findByInviteCode.mockResolvedValue(null);
      await expect(service.joinByInviteCode('bad-code', joinDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ConflictException if email belongs to existing user', async () => {
      repository.findByInviteCode.mockResolvedValue({
        id: '1', slug: 'test', name: 'Test', _count: { memberships: 1 },
      } as never);
      usersService.findByEmail.mockResolvedValue({
        id: 'existing-user', email: 'john@example.com',
      } as never);
      repository.isMember.mockResolvedValue(false);

      await expect(service.joinByInviteCode('valid-code', joinDto)).rejects.toThrow(
        ConflictException,
      );
      expect(jwtService.sign).not.toHaveBeenCalled();
    });

    it('should throw ConflictException if existing user is already a member', async () => {
      repository.findByInviteCode.mockResolvedValue({
        id: '1', slug: 'test', name: 'Test', _count: { memberships: 1 },
      } as never);
      usersService.findByEmail.mockResolvedValue({
        id: 'existing-user', email: 'john@example.com',
      } as never);
      repository.isMember.mockResolvedValue(true);

      await expect(service.joinByInviteCode('valid-code', joinDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should create user, add member, and return JWT for new users', async () => {
      repository.findByInviteCode.mockResolvedValue({
        id: '1', slug: 'test', name: 'Test', _count: { memberships: 1 },
      } as never);
      usersService.findByEmail.mockResolvedValue(null);
      usersService.createUser.mockResolvedValue({
        id: 'new-user', email: 'john@example.com', name: 'John',
      } as never);
      repository.isMember.mockResolvedValue(false);
      repository.addMember.mockResolvedValue({} as never);

      const result = await service.joinByInviteCode('valid-code', joinDto);

      expect(usersService.createUser).toHaveBeenCalledWith({
        email: 'john@example.com',
        name: 'John',
      });
      expect(repository.addMember).toHaveBeenCalledWith('1', 'new-user');
      expect(result.accessToken).toBe('mock-jwt-token');
      expect(result.communitySlug).toBe('test');
    });

    it('should normalize email to lowercase', async () => {
      repository.findByInviteCode.mockResolvedValue({
        id: '1', slug: 'test', name: 'Test', _count: { memberships: 1 },
      } as never);
      usersService.findByEmail.mockResolvedValue(null);
      usersService.createUser.mockResolvedValue({
        id: 'new-user', email: 'john@example.com', name: 'John',
      } as never);
      repository.addMember.mockResolvedValue({} as never);

      await service.joinByInviteCode('valid-code', {
        name: 'John',
        email: 'John@Example.COM',
      });

      expect(usersService.findByEmail).toHaveBeenCalledWith('john@example.com');
    });

    it('should handle race condition on addMember (P2002)', async () => {
      repository.findByInviteCode.mockResolvedValue({
        id: '1', slug: 'test', name: 'Test', _count: { memberships: 1 },
      } as never);
      usersService.findByEmail.mockResolvedValue(null);
      usersService.createUser.mockResolvedValue({
        id: 'new-user', email: 'john@example.com', name: 'John',
      } as never);
      repository.addMember.mockRejectedValue({ code: 'P2002' });

      await expect(service.joinByInviteCode('valid-code', joinDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('update', () => {
    it('should throw ForbiddenException if user is not owner/admin', async () => {
      repository.findBySlug.mockResolvedValue({
        id: '1', name: 'Test', slug: 'test', memberships: [], _count: { memberships: 1 },
      } as never);
      repository.getMemberRole.mockResolvedValue('MEMBER');

      await expect(service.update('test', 'user-1', { name: 'New Name' })).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should update community for owner', async () => {
      repository.findBySlug.mockResolvedValue({
        id: '1', name: 'Test', slug: 'test', memberships: [], _count: { memberships: 1 },
      } as never);
      repository.getMemberRole.mockResolvedValue('OWNER');
      repository.update.mockResolvedValue({ id: '1', name: 'Updated' } as never);

      const result = await service.update('test', 'user-1', { name: 'Updated' });
      expect(repository.update).toHaveBeenCalledWith('1', { name: 'Updated' });
      expect(result).toBeDefined();
    });
  });

  describe('remove', () => {
    it('should throw ForbiddenException if user is not owner', async () => {
      repository.findBySlug.mockResolvedValue({
        id: '1', name: 'Test', slug: 'test', memberships: [], _count: { memberships: 1 },
      } as never);
      repository.getMemberRole.mockResolvedValue('ADMIN');

      await expect(service.remove('test', 'user-1')).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException if community has games', async () => {
      repository.findBySlug.mockResolvedValue({
        id: '1', name: 'Test', slug: 'test', memberships: [], _count: { memberships: 1 },
      } as never);
      repository.getMemberRole.mockResolvedValue('OWNER');
      repository.hasGames.mockResolvedValue(true);

      await expect(service.remove('test', 'user-1')).rejects.toThrow(BadRequestException);
    });

    it('should delete community for owner with no games', async () => {
      repository.findBySlug.mockResolvedValue({
        id: '1', name: 'Test', slug: 'test', memberships: [], _count: { memberships: 1 },
      } as never);
      repository.getMemberRole.mockResolvedValue('OWNER');
      repository.hasGames.mockResolvedValue(false);
      repository.remove.mockResolvedValue({} as never);

      const result = await service.remove('test', 'user-1');
      expect(result.deleted).toBe(true);
      expect(repository.remove).toHaveBeenCalledWith('1');
    });
  });
});
