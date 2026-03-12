import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { GamesService } from './games.service';
import { GamesRepository } from './games.repository';
import { VenuesService } from '../venues/venues.service';
import { CommunitiesService } from '../communities/communities.service';
import { PrismaService } from '../prisma/prisma.service';

describe('GamesService', () => {
  let service: GamesService;
  let repository: jest.Mocked<GamesRepository>;
  let venuesService: jest.Mocked<VenuesService>;
  let communitiesService: jest.Mocked<CommunitiesService>;
  let prisma: jest.Mocked<PrismaService>;

  const mockVenue = {
    id: 'venue-1',
    name: 'Central Park',
    address: '123 Main St',
    latitude: null,
    longitude: null,
    surfaceType: 'grass',
    capacity: null,
    verified: false,
  };

  const mockGame = {
    id: 'game-1',
    slug: 'football-abc12345',
    sport: 'FOOTBALL',
    status: 'OPEN',
    visibility: 'PUBLIC',
    startsAt: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
    endsAt: null,
    maxPlayers: 10,
    minPlayers: null,
    skillLevel: null,
    notes: null,
    isRecurring: false,
    escalatesAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    organizerId: 'user-1',
    venueId: 'venue-1',
    communityId: null,
    venue: mockVenue,
    organizer: { id: 'user-1', name: 'John', avatarUrl: null },
    community: null,
    attendances: [],
    _count: { attendances: 0 },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GamesService,
        {
          provide: GamesRepository,
          useValue: {
            create: jest.fn(),
            findBySlug: jest.fn(),
            createAttendance: jest.fn(),
            updateStatus: jest.fn(),
            findAttendance: jest.fn(),
          },
        },
        {
          provide: VenuesService,
          useValue: {
            findById: jest.fn(),
          },
        },
        {
          provide: CommunitiesService,
          useValue: {
            isMember: jest.fn(),
          },
        },
        {
          provide: PrismaService,
          useValue: {
            $transaction: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(GamesService);
    repository = module.get(GamesRepository);
    venuesService = module.get(VenuesService);
    communitiesService = module.get(CommunitiesService);
    prisma = module.get(PrismaService);
  });

  describe('create', () => {
    const futureDate = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
    const createDto = {
      sport: 'FOOTBALL' as const,
      venueId: 'venue-1',
      startsAt: futureDate,
      maxPlayers: 10,
      visibility: 'PUBLIC' as const,
      preConfirmUserIds: [],
      includeOrganizer: true,
    };

    beforeEach(() => {
      venuesService.findById.mockResolvedValue(mockVenue as never);
      repository.findBySlug.mockResolvedValue(mockGame as never);
    });

    it('should create a game successfully', async () => {
      prisma.$transaction.mockImplementation((callback) =>
        callback({
          game: { create: repository.create },
          attendance: { create: repository.createAttendance },
        } as never),
      );
      repository.create.mockResolvedValue(mockGame as never);

      const result = await service.create('user-1', createDto);

      expect(venuesService.findById).toHaveBeenCalledWith('venue-1');
      expect(repository.create).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should reject game with startsAt in the past', async () => {
      const pastDate = new Date(Date.now() - 1000).toISOString();
      const badDto = { ...createDto, startsAt: pastDate };

      await expect(service.create('user-1', badDto)).rejects.toThrow(BadRequestException);
      expect(venuesService.findById).not.toHaveBeenCalled();
    });

    it('should reject when not a community member for community games', async () => {
      const communityDto = {
        ...createDto,
        communityId: 'community-1',
        visibility: 'COMMUNITY_ONLY' as const,
      };
      communitiesService.isMember.mockResolvedValue(false);

      await expect(service.create('user-1', communityDto)).rejects.toThrow(ForbiddenException);
    });

    it('should reject when pre-confirmed players exceed maxPlayers', async () => {
      const overflowDto = {
        ...createDto,
        maxPlayers: 2,
        preConfirmUserIds: ['user-2', 'user-3'],
        includeOrganizer: true, // 3 total > 2 max
      };

      await expect(service.create('user-1', overflowDto)).rejects.toThrow(BadRequestException);
    });

    it('should create game with pre-confirmed users', async () => {
      const dtoWithPreConfirm = {
        ...createDto,
        preConfirmUserIds: ['user-2', 'user-3'],
        communityId: 'community-1',
        visibility: 'COMMUNITY_ONLY' as const,
      };

      communitiesService.isMember.mockResolvedValue(true);
      prisma.$transaction.mockImplementation((callback) =>
        callback({
          game: { create: repository.create },
          attendance: { create: repository.createAttendance },
        } as never),
      );
      repository.create.mockResolvedValue(mockGame as never);

      await service.create('user-1', dtoWithPreConfirm);

      expect(repository.createAttendance).toHaveBeenCalledTimes(3); // organizer + 2 pre-confirmed
    });
  });

  describe('findBySlug', () => {
    it('should throw NotFoundException if game not found', async () => {
      repository.findBySlug.mockResolvedValue(null);

      await expect(service.findBySlug('nonexistent')).rejects.toThrow(NotFoundException);
    });

    it('should return public game without userId', async () => {
      repository.findBySlug.mockResolvedValue(mockGame as never);

      const result = await service.findBySlug('football-abc12345');

      expect(result).toBeDefined();
      expect(result.slug).toBe('football-abc12345');
      expect(result.myAttendance).toBeNull();
    });

    it('should throw NotFoundException for community-only game without userId', async () => {
      const communityGame = {
        ...mockGame,
        visibility: 'COMMUNITY_ONLY',
        communityId: 'community-1',
      };
      repository.findBySlug.mockResolvedValue(communityGame as never);

      await expect(service.findBySlug('football-abc12345')).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException for community-only game when not a member', async () => {
      const communityGame = {
        ...mockGame,
        visibility: 'COMMUNITY_ONLY',
        communityId: 'community-1',
      };
      repository.findBySlug.mockResolvedValue(communityGame as never);
      communitiesService.isMember.mockResolvedValue(false);

      await expect(service.findBySlug('football-abc12345', 'user-2')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should return community-only game for community member', async () => {
      const communityGame = {
        ...mockGame,
        visibility: 'COMMUNITY_ONLY',
        communityId: 'community-1',
        community: {
          id: 'community-1',
          name: 'Test Community',
          slug: 'test',
          sport: 'FOOTBALL',
          avatarUrl: null,
          _count: { memberships: 5 },
        },
      };
      repository.findBySlug.mockResolvedValue(communityGame as never);
      communitiesService.isMember.mockResolvedValue(true);
      repository.findAttendance.mockResolvedValue(null);

      const result = await service.findBySlug('football-abc12345', 'user-1');

      expect(result).toBeDefined();
      expect(result.slug).toBe('football-abc12345');
      expect(result.community).toBeDefined();
    });

    it('should include myAttendance when user has attendance', async () => {
      const attendance = {
        id: 'att-1',
        status: 'CONFIRMED',
        isPreConfirmed: false,
        respondedAt: new Date(),
        plusOnes: 0,
        teamId: null,
        user: { id: 'user-1', name: 'John', avatarUrl: null },
      };
      repository.findBySlug.mockResolvedValue(mockGame as never);
      repository.findAttendance.mockResolvedValue(attendance as never);

      const result = await service.findBySlug('football-abc12345', 'user-1');

      expect(result.myAttendance).toBeDefined();
      expect(result.myAttendance?.status).toBe('CONFIRMED');
    });
  });
});
