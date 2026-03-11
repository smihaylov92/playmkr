import { Test, TestingModule } from '@nestjs/testing';
import { CommunitiesController } from './communities.controller';
import { CommunitiesService } from './communities.service';

describe('CommunitiesController', () => {
  let controller: CommunitiesController;
  let service: jest.Mocked<CommunitiesService>;

  const mockUser = { user: { id: 'user-1' } };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CommunitiesController],
      providers: [
        {
          provide: CommunitiesService,
          useValue: {
            create: jest.fn(),
            findBySlug: jest.fn(),
            findUserCommunities: jest.fn(),
            generateInviteLink: jest.fn(),
            getInviteInfo: jest.fn(),
            joinByInviteCode: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get(CommunitiesController);
    service = module.get(CommunitiesService);
  });

  describe('create', () => {
    it('should delegate to service with userId and dto', async () => {
      const dto = { name: 'Test Community' };
      const expected = { id: '1', name: 'Test Community', slug: 'test-community-abc' };
      service.create.mockResolvedValue(expected as never);

      const result = await controller.create(mockUser, dto);

      expect(service.create).toHaveBeenCalledWith('user-1', dto);
      expect(result).toEqual(expected);
    });
  });

  describe('findMyCommunities', () => {
    it('should delegate to service with userId', async () => {
      const expected = [{ id: '1', name: 'My Community' }];
      service.findUserCommunities.mockResolvedValue(expected as never);

      const result = await controller.findMyCommunities(mockUser);

      expect(service.findUserCommunities).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(expected);
    });
  });

  describe('getInviteInfo', () => {
    it('should delegate to service with inviteCode', async () => {
      const expected = { name: 'Test', sport: 'FOOTBALL', memberCount: 5 };
      service.getInviteInfo.mockResolvedValue(expected as never);

      const result = await controller.getInviteInfo('abc123');

      expect(service.getInviteInfo).toHaveBeenCalledWith('abc123');
      expect(result).toEqual(expected);
    });
  });

  describe('joinByInviteCode', () => {
    it('should delegate to service with inviteCode and dto', async () => {
      const dto = { name: 'John', email: 'john@example.com' };
      const expected = { accessToken: 'jwt', communitySlug: 'test', communityName: 'Test' };
      service.joinByInviteCode.mockResolvedValue(expected as never);

      const result = await controller.joinByInviteCode('abc123', dto);

      expect(service.joinByInviteCode).toHaveBeenCalledWith('abc123', dto);
      expect(result).toEqual(expected);
    });
  });

  describe('findBySlug', () => {
    it('should delegate to service with slug', async () => {
      const expected = { id: '1', name: 'Test', slug: 'test' };
      service.findBySlug.mockResolvedValue(expected as never);

      const result = await controller.findBySlug('test');

      expect(service.findBySlug).toHaveBeenCalledWith('test');
      expect(result).toEqual(expected);
    });
  });

  describe('update', () => {
    it('should delegate to service with slug, userId, and dto', async () => {
      const dto = { name: 'Updated' };
      const expected = { id: '1', name: 'Updated' };
      service.update.mockResolvedValue(expected as never);

      const result = await controller.update('test', mockUser, dto);

      expect(service.update).toHaveBeenCalledWith('test', 'user-1', dto);
      expect(result).toEqual(expected);
    });
  });

  describe('remove', () => {
    it('should delegate to service with slug and userId', async () => {
      const expected = { deleted: true };
      service.remove.mockResolvedValue(expected as never);

      const result = await controller.remove('test', mockUser);

      expect(service.remove).toHaveBeenCalledWith('test', 'user-1');
      expect(result).toEqual(expected);
    });
  });

  describe('generateInviteLink', () => {
    it('should delegate to service with slug and userId', async () => {
      const expected = { inviteCode: 'abc', inviteUrl: 'http://localhost:3000/communities/join/abc' };
      service.generateInviteLink.mockResolvedValue(expected as never);

      const result = await controller.generateInviteLink('test', mockUser);

      expect(service.generateInviteLink).toHaveBeenCalledWith('test', 'user-1');
      expect(result).toEqual(expected);
    });
  });
});
