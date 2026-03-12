import { Test, TestingModule } from '@nestjs/testing';
import { GamesController } from './games.controller';
import { GamesService } from './games.service';

describe('GamesController', () => {
  let controller: GamesController;
  let service: jest.Mocked<GamesService>;

  const mockGameDetail = {
    id: 'game-1',
    slug: 'football-abc12345',
    sport: 'FOOTBALL',
    status: 'OPEN',
    visibility: 'PUBLIC',
    startsAt: new Date().toISOString(),
    endsAt: null,
    maxPlayers: 10,
    minPlayers: null,
    skillLevel: null,
    notes: null,
    isRecurring: false,
    escalatesAt: null,
    confirmedCount: 1,
    venue: {
      id: 'venue-1',
      name: 'Central Park',
      address: '123 Main St',
      latitude: null,
      longitude: null,
      surfaceType: 'grass',
      capacity: null,
      verified: false,
    },
    organizer: { id: 'user-1', name: 'John', avatarUrl: null },
    community: null,
    attendances: [],
    myAttendance: null,
    teams: [],
    createdAt: new Date().toISOString(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GamesController],
      providers: [
        {
          provide: GamesService,
          useValue: {
            create: jest.fn(),
            findBySlug: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get(GamesController);
    service = module.get(GamesService);
  });

  describe('create', () => {
    it('should create a game', async () => {
      const createDto = {
        sport: 'FOOTBALL' as const,
        venueId: 'venue-1',
        startsAt: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        maxPlayers: 10,
        visibility: 'PUBLIC' as const,
        preConfirmUserIds: [],
        includeOrganizer: true,
      };
      const req = { user: { id: 'user-1' } };

      service.create.mockResolvedValue(mockGameDetail as never);

      const result = await controller.create(req, createDto);

      expect(service.create).toHaveBeenCalledWith('user-1', createDto);
      expect(result).toEqual(mockGameDetail);
    });
  });

  describe('findBySlug', () => {
    it('should find game by slug with authenticated user', async () => {
      const req = { user: { id: 'user-1' } };
      service.findBySlug.mockResolvedValue(mockGameDetail as never);

      const result = await controller.findBySlug('football-abc12345', req);

      expect(service.findBySlug).toHaveBeenCalledWith('football-abc12345', 'user-1');
      expect(result).toEqual(mockGameDetail);
    });

    it('should find game by slug without authentication', async () => {
      const req = {};
      service.findBySlug.mockResolvedValue(mockGameDetail as never);

      const result = await controller.findBySlug('football-abc12345', req);

      expect(service.findBySlug).toHaveBeenCalledWith('football-abc12345', undefined);
      expect(result).toEqual(mockGameDetail);
    });
  });
});
