import { Test, TestingModule } from '@nestjs/testing';
import { AttendanceController } from './attendance.controller';
import { AttendanceService } from './attendance.service';
import type { AttendanceResponse } from '@playmkr/shared';

describe('AttendanceController', () => {
  let controller: AttendanceController;
  let service: jest.Mocked<AttendanceService>;

  const mockResponse: AttendanceResponse = {
    attendance: {
      id: 'attendance-1',
      status: 'CONFIRMED',
      isPreConfirmed: false,
      respondedAt: new Date().toISOString(),
      plusOnes: 0,
      user: {
        id: 'user-1',
        name: 'John Doe',
        avatarUrl: null,
      },
      teamId: null,
    },
    confirmedCount: 5,
    spotsRemaining: 5,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AttendanceController],
      providers: [
        {
          provide: AttendanceService,
          useValue: {
            join: jest.fn(),
            leave: jest.fn(),
            removePlayer: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get(AttendanceController);
    service = module.get(AttendanceService);
  });

  describe('join', () => {
    it('should call service.join with slug and userId', async () => {
      service.join.mockResolvedValue(mockResponse);

      const req = { user: { id: 'user-1' } };
      const result = await controller.join('football-abc12345', req);

      expect(service.join).toHaveBeenCalledWith('football-abc12345', 'user-1');
      expect(result).toEqual(mockResponse);
    });
  });

  describe('leave', () => {
    it('should call service.leave with slug and userId', async () => {
      service.leave.mockResolvedValue({
        ...mockResponse,
        attendance: { ...mockResponse.attendance, status: 'DECLINED' },
      });

      const req = { user: { id: 'user-1' } };
      const result = await controller.leave('football-abc12345', req);

      expect(service.leave).toHaveBeenCalledWith('football-abc12345', 'user-1');
      expect(result.attendance.status).toBe('DECLINED');
    });
  });

  describe('removePlayer', () => {
    it('should call service.removePlayer with slug, organizerId, and targetUserId', async () => {
      service.removePlayer.mockResolvedValue({
        ...mockResponse,
        attendance: { ...mockResponse.attendance, status: 'DECLINED' },
      });

      const req = { user: { id: 'organizer-1' } };
      const result = await controller.removePlayer('football-abc12345', 'user-1', req);

      expect(service.removePlayer).toHaveBeenCalledWith(
        'football-abc12345',
        'organizer-1',
        'user-1',
      );
      expect(result.attendance.status).toBe('DECLINED');
    });
  });
});
