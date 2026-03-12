import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AttendanceRepository } from './attendance.repository';
import { CommunitiesService } from '../communities/communities.service';
import type { AttendanceResponse, AttendanceStatus } from '@playmkr/shared';

@Injectable()
export class AttendanceService {
  constructor(
    private readonly attendanceRepository: AttendanceRepository,
    private readonly communitiesService: CommunitiesService,
  ) {}

  async join(slug: string, userId: string): Promise<AttendanceResponse> {
    // 1. Find game by slug (via repository, not direct Prisma)
    const game = await this.attendanceRepository.findGameBySlug(slug);
    if (!game) throw new NotFoundException('Game not found');

    // 2. Check game is OPEN
    if (game.status !== 'OPEN') {
      throw new BadRequestException('Game is not open for attendance');
    }

    // 3. If COMMUNITY_ONLY, verify membership (return 404, not 403, to avoid info leak)
    if (game.visibility === 'COMMUNITY_ONLY' && game.communityId) {
      const isMember = await this.communitiesService.isMember(game.communityId, userId);
      if (!isMember) {
        throw new NotFoundException('Game not found');
      }
    }

    // 4. Check capacity BEFORE any attendance changes (count reserved spots: CONFIRMED + PENDING)
    const reservedSpots = await this.attendanceRepository.countReservedSpots(game.id);

    // 5. Check for existing attendance
    const existingAttendance = await this.attendanceRepository.findByGameAndUser(
      game.id,
      userId,
    );

    let attendance;

    if (existingAttendance) {
      if (existingAttendance.status === 'CONFIRMED') {
        throw new ConflictException('Already attending this game');
      }

      // For DECLINED users, check capacity before re-joining (they don't hold a spot)
      if (existingAttendance.status === 'DECLINED') {
        if (reservedSpots >= game.maxPlayers) {
          throw new ConflictException('Game is full');
        }
      }
      // PENDING_CONFIRMATION already holds a spot, so no extra capacity check needed

      attendance = await this.attendanceRepository.updateStatus(
        existingAttendance.id,
        'CONFIRMED',
        new Date(),
      );
    } else {
      // New attendance — check capacity
      if (reservedSpots >= game.maxPlayers) {
        throw new ConflictException('Game is full');
      }

      attendance = await this.attendanceRepository.create({
        userId,
        gameId: game.id,
        status: 'CONFIRMED',
        isPreConfirmed: false,
        respondedAt: new Date(),
      });
    }

    // 6. Update game status to FULL if needed
    const newReservedSpots = await this.attendanceRepository.countReservedSpots(game.id);
    if (newReservedSpots >= game.maxPlayers) {
      await this.attendanceRepository.updateGameStatus(game.id, 'FULL');
    }

    // 7. Return response
    return this.buildResponse(attendance, game.id, game.maxPlayers);
  }

  async leave(slug: string, userId: string): Promise<AttendanceResponse> {
    // 1. Find game by slug
    const game = await this.attendanceRepository.findGameBySlug(slug);
    if (!game) throw new NotFoundException('Game not found');

    // 2. Check game is not COMPLETED or CANCELLED
    if (game.status === 'COMPLETED' || game.status === 'CANCELLED') {
      throw new BadRequestException('Game is not open for attendance changes');
    }

    // 3. Find user's attendance
    const attendance = await this.attendanceRepository.findByGameAndUser(game.id, userId);
    if (!attendance) {
      throw new NotFoundException('You are not attending this game');
    }

    // 4. Organizer cannot leave
    if (game.organizerId === userId) {
      throw new ForbiddenException('Organizer cannot leave their own game');
    }

    // 5. Update to DECLINED
    const updatedAttendance = await this.attendanceRepository.updateStatus(
      attendance.id,
      'DECLINED',
      new Date(),
    );

    // 6. If game was FULL, set back to OPEN
    if (game.status === 'FULL') {
      await this.attendanceRepository.updateGameStatus(game.id, 'OPEN');
    }

    // 7. Return response
    return this.buildResponse(updatedAttendance, game.id, game.maxPlayers);
  }

  async removePlayer(
    slug: string,
    organizerUserId: string,
    targetUserId: string,
  ): Promise<AttendanceResponse> {
    // 1. Find game by slug
    const game = await this.attendanceRepository.findGameBySlug(slug);
    if (!game) throw new NotFoundException('Game not found');

    // 2. Verify organizer
    if (game.organizerId !== organizerUserId) {
      throw new ForbiddenException('Only the game organizer can remove players');
    }

    // 3. Organizer cannot remove themselves
    if (targetUserId === organizerUserId) {
      throw new BadRequestException('Cannot remove yourself as organizer');
    }

    // 4. Find target user's attendance
    const attendance = await this.attendanceRepository.findByGameAndUser(game.id, targetUserId);
    if (!attendance) {
      throw new NotFoundException('Player is not attending this game');
    }

    // 5. Update to DECLINED
    const updatedAttendance = await this.attendanceRepository.updateStatus(
      attendance.id,
      'DECLINED',
      new Date(),
    );

    // 6. If game was FULL, set back to OPEN
    if (game.status === 'FULL') {
      await this.attendanceRepository.updateGameStatus(game.id, 'OPEN');
    }

    // 7. Return response
    return this.buildResponse(updatedAttendance, game.id, game.maxPlayers);
  }

  private async buildResponse(
    attendance: {
      id: string;
      status: string;
      isPreConfirmed: boolean;
      respondedAt: Date | null;
      plusOnes: number;
      teamId: string | null;
      user: {
        id: string;
        name: string;
        avatarUrl: string | null;
      };
    },
    gameId: string,
    maxPlayers: number,
  ): Promise<AttendanceResponse> {
    const confirmedCount = await this.attendanceRepository.countReservedSpots(gameId);
    return {
      attendance: {
        id: attendance.id,
        status: attendance.status as AttendanceStatus,
        isPreConfirmed: attendance.isPreConfirmed,
        respondedAt: attendance.respondedAt?.toISOString() ?? null,
        plusOnes: attendance.plusOnes,
        user: attendance.user,
        teamId: attendance.teamId,
      },
      confirmedCount,
      spotsRemaining: maxPlayers - confirmedCount,
    };
  }
}
