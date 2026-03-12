import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { AttendanceService } from './attendance.service';
import { AttendanceRepository } from './attendance.repository';
import { CommunitiesService } from '../communities/communities.service';

describe('AttendanceService', () => {
  let service: AttendanceService;
  let repository: jest.Mocked<AttendanceRepository>;
  let communitiesService: jest.Mocked<CommunitiesService>;

  const mockGame = {
    id: 'game-1',
    slug: 'football-abc12345',
    sport: 'FOOTBALL',
    status: 'OPEN',
    visibility: 'PUBLIC',
    startsAt: new Date('2026-04-01T10:00:00Z'),
    maxPlayers: 10,
    minPlayers: 6,
    organizerId: 'organizer-1',
    venueId: 'venue-1',
    communityId: null,
  };

  const mockAttendance = {
    id: 'attendance-1',
    status: 'CONFIRMED',
    isPreConfirmed: false,
    respondedAt: new Date(),
    plusOnes: 0,
    teamId: null,
    user: {
      id: 'user-1',
      name: 'John Doe',
      avatarUrl: null,
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AttendanceService,
        {
          provide: AttendanceRepository,
          useValue: {
            findByGameAndUser: jest.fn(),
            create: jest.fn(),
            updateStatus: jest.fn(),
            countConfirmed: jest.fn(),
            countReservedSpots: jest.fn(),
            findGameBySlug: jest.fn(),
            updateGameStatus: jest.fn(),
          },
        },
        {
          provide: CommunitiesService,
          useValue: {
            isMember: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(AttendanceService);
    repository = module.get(AttendanceRepository);
    communitiesService = module.get(CommunitiesService);
  });

  describe('join', () => {
    it('should create new attendance when user is not attending', async () => {
      repository.findGameBySlug.mockResolvedValue(mockGame as never);
      repository.countReservedSpots.mockResolvedValue(5);
      repository.findByGameAndUser.mockResolvedValue(null);
      repository.create.mockResolvedValue(mockAttendance as never);

      const result = await service.join('football-abc12345', 'user-1');

      expect(repository.create).toHaveBeenCalledWith({
        userId: 'user-1',
        gameId: 'game-1',
        status: 'CONFIRMED',
        isPreConfirmed: false,
        respondedAt: expect.any(Date),
      });
      expect(result.attendance.status).toBe('CONFIRMED');
    });

    it('should update PENDING_CONFIRMATION to CONFIRMED', async () => {
      const pendingAttendance = {
        ...mockAttendance,
        status: 'PENDING_CONFIRMATION',
        isPreConfirmed: true,
      };
      repository.findGameBySlug.mockResolvedValue(mockGame as never);
      repository.countReservedSpots.mockResolvedValue(5);
      repository.findByGameAndUser.mockResolvedValue(pendingAttendance as never);
      repository.updateStatus.mockResolvedValue({
        ...pendingAttendance,
        status: 'CONFIRMED',
      } as never);

      const result = await service.join('football-abc12345', 'user-1');

      expect(repository.updateStatus).toHaveBeenCalledWith(
        'attendance-1',
        'CONFIRMED',
        expect.any(Date),
      );
      expect(result.attendance.status).toBe('CONFIRMED');
    });

    it('should throw ConflictException when already confirmed', async () => {
      repository.findGameBySlug.mockResolvedValue(mockGame as never);
      repository.countReservedSpots.mockResolvedValue(5);
      repository.findByGameAndUser.mockResolvedValue(mockAttendance as never);

      await expect(service.join('football-abc12345', 'user-1')).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw ConflictException when game is full (new user)', async () => {
      repository.findGameBySlug.mockResolvedValue(mockGame as never);
      repository.countReservedSpots.mockResolvedValue(10);
      repository.findByGameAndUser.mockResolvedValue(null);

      await expect(service.join('football-abc12345', 'user-1')).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw ConflictException when game is full (declined user re-joining)', async () => {
      const declinedAttendance = {
        ...mockAttendance,
        status: 'DECLINED',
      };
      repository.findGameBySlug.mockResolvedValue(mockGame as never);
      repository.countReservedSpots.mockResolvedValue(10);
      repository.findByGameAndUser.mockResolvedValue(declinedAttendance as never);

      await expect(service.join('football-abc12345', 'user-1')).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw BadRequestException when game is not OPEN', async () => {
      repository.findGameBySlug.mockResolvedValue({
        ...mockGame,
        status: 'COMPLETED',
      } as never);

      await expect(service.join('football-abc12345', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw NotFoundException for community-only game if not member', async () => {
      repository.findGameBySlug.mockResolvedValue({
        ...mockGame,
        visibility: 'COMMUNITY_ONLY',
        communityId: 'community-1',
      } as never);
      communitiesService.isMember.mockResolvedValue(false);

      await expect(service.join('football-abc12345', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should update game status to FULL when maxPlayers reached', async () => {
      repository.findGameBySlug.mockResolvedValue(mockGame as never);
      repository.countReservedSpots
        .mockResolvedValueOnce(9)   // before check
        .mockResolvedValueOnce(10); // after confirm
      repository.findByGameAndUser.mockResolvedValue(null);
      repository.create.mockResolvedValue(mockAttendance as never);
      repository.updateGameStatus.mockResolvedValue(mockGame as never);

      await service.join('football-abc12345', 'user-1');

      expect(repository.updateGameStatus).toHaveBeenCalledWith('game-1', 'FULL');
    });

    it('should throw NotFoundException when game not found', async () => {
      repository.findGameBySlug.mockResolvedValue(null);

      await expect(service.join('nonexistent', 'user-1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('leave', () => {
    it('should update attendance to DECLINED', async () => {
      repository.findGameBySlug.mockResolvedValue(mockGame as never);
      repository.findByGameAndUser.mockResolvedValue(mockAttendance as never);
      repository.updateStatus.mockResolvedValue({
        ...mockAttendance,
        status: 'DECLINED',
      } as never);
      repository.countReservedSpots.mockResolvedValue(4);

      const result = await service.leave('football-abc12345', 'user-1');

      expect(repository.updateStatus).toHaveBeenCalledWith(
        'attendance-1',
        'DECLINED',
        expect.any(Date),
      );
      expect(result.attendance.status).toBe('DECLINED');
    });

    it('should throw ForbiddenException when organizer tries to leave', async () => {
      repository.findGameBySlug.mockResolvedValue(mockGame as never);
      repository.findByGameAndUser.mockResolvedValue(mockAttendance as never);

      await expect(service.leave('football-abc12345', 'organizer-1')).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw NotFoundException when not attending', async () => {
      repository.findGameBySlug.mockResolvedValue(mockGame as never);
      repository.findByGameAndUser.mockResolvedValue(null);

      await expect(service.leave('football-abc12345', 'user-1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when game is COMPLETED', async () => {
      repository.findGameBySlug.mockResolvedValue({
        ...mockGame,
        status: 'COMPLETED',
      } as never);

      await expect(service.leave('football-abc12345', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException when game is CANCELLED', async () => {
      repository.findGameBySlug.mockResolvedValue({
        ...mockGame,
        status: 'CANCELLED',
      } as never);

      await expect(service.leave('football-abc12345', 'user-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should update game status to OPEN when leaving a FULL game', async () => {
      repository.findGameBySlug.mockResolvedValue({
        ...mockGame,
        status: 'FULL',
      } as never);
      repository.findByGameAndUser.mockResolvedValue(mockAttendance as never);
      repository.updateStatus.mockResolvedValue({
        ...mockAttendance,
        status: 'DECLINED',
      } as never);
      repository.countReservedSpots.mockResolvedValue(9);
      repository.updateGameStatus.mockResolvedValue(mockGame as never);

      await service.leave('football-abc12345', 'user-1');

      expect(repository.updateGameStatus).toHaveBeenCalledWith('game-1', 'OPEN');
    });
  });

  describe('removePlayer', () => {
    it('should remove player as organizer', async () => {
      repository.findGameBySlug.mockResolvedValue(mockGame as never);
      repository.findByGameAndUser.mockResolvedValue(mockAttendance as never);
      repository.updateStatus.mockResolvedValue({
        ...mockAttendance,
        status: 'DECLINED',
      } as never);
      repository.countReservedSpots.mockResolvedValue(4);

      const result = await service.removePlayer(
        'football-abc12345',
        'organizer-1',
        'user-1',
      );

      expect(repository.updateStatus).toHaveBeenCalledWith(
        'attendance-1',
        'DECLINED',
        expect.any(Date),
      );
      expect(result.attendance.status).toBe('DECLINED');
    });

    it('should throw ForbiddenException when not organizer', async () => {
      repository.findGameBySlug.mockResolvedValue(mockGame as never);

      await expect(
        service.removePlayer('football-abc12345', 'non-organizer', 'user-1'),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw BadRequestException when organizer tries to remove themselves', async () => {
      repository.findGameBySlug.mockResolvedValue(mockGame as never);

      await expect(
        service.removePlayer('football-abc12345', 'organizer-1', 'organizer-1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when player not attending', async () => {
      repository.findGameBySlug.mockResolvedValue(mockGame as never);
      repository.findByGameAndUser.mockResolvedValue(null);

      await expect(
        service.removePlayer('football-abc12345', 'organizer-1', 'user-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException when game not found', async () => {
      repository.findGameBySlug.mockResolvedValue(null);

      await expect(
        service.removePlayer('nonexistent', 'organizer-1', 'user-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should update game status to OPEN when removing from FULL game', async () => {
      repository.findGameBySlug.mockResolvedValue({
        ...mockGame,
        status: 'FULL',
      } as never);
      repository.findByGameAndUser.mockResolvedValue(mockAttendance as never);
      repository.updateStatus.mockResolvedValue({
        ...mockAttendance,
        status: 'DECLINED',
      } as never);
      repository.countReservedSpots.mockResolvedValue(9);
      repository.updateGameStatus.mockResolvedValue(mockGame as never);

      await service.removePlayer('football-abc12345', 'organizer-1', 'user-1');

      expect(repository.updateGameStatus).toHaveBeenCalledWith('game-1', 'OPEN');
    });
  });
});
