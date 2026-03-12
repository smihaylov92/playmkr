import { Injectable } from '@nestjs/common';
import { type AttendanceStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AttendanceRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByGameAndUser(gameId: string, userId: string) {
    return this.prisma.attendance.findUnique({
      where: { userId_gameId: { userId, gameId } },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    });
  }

  create(data: {
    userId: string;
    gameId: string;
    status: string;
    isPreConfirmed: boolean;
    respondedAt: Date | null;
  }) {
    return this.prisma.attendance.create({
      data: {
        userId: data.userId,
        gameId: data.gameId,
        status: data.status as AttendanceStatus,
        isPreConfirmed: data.isPreConfirmed,
        respondedAt: data.respondedAt,
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    });
  }

  updateStatus(id: string, status: string, respondedAt: Date) {
    return this.prisma.attendance.update({
      where: { id },
      data: {
        status: status as AttendanceStatus,
        respondedAt,
      },
      include: {
        user: { select: { id: true, name: true, avatarUrl: true } },
      },
    });
  }

  countReservedSpots(gameId: string): Promise<number> {
    return this.prisma.attendance.count({
      where: {
        gameId,
        status: { in: ['CONFIRMED', 'PENDING_CONFIRMATION'] },
      },
    });
  }

  countConfirmed(gameId: string): Promise<number> {
    return this.prisma.attendance.count({
      where: { gameId, status: 'CONFIRMED' },
    });
  }

  findGameBySlug(slug: string) {
    return this.prisma.game.findUnique({ where: { slug } });
  }

  updateGameStatus(gameId: string, status: string) {
    return this.prisma.game.update({
      where: { id: gameId },
      data: { status: status as import('@prisma/client').GameStatus },
    });
  }
}
