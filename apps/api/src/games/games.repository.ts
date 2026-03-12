import { Injectable } from '@nestjs/common';
import {
  type Sport,
  type GameStatus,
  type GameVisibility,
  type SkillLevel,
  type AttendanceStatus,
  type Prisma,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class GamesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(
    tx: Prisma.TransactionClient,
    data: {
      slug: string;
      sport: string;
      status: string;
      visibility: string;
      startsAt: Date;
      endsAt?: Date;
      maxPlayers: number;
      minPlayers?: number;
      skillLevel?: string;
      notes?: string;
      isRecurring: boolean;
      escalatesAt?: Date;
      organizerId: string;
      venueId: string;
      communityId?: string;
    },
  ) {
    return tx.game.create({
      data: {
        slug: data.slug,
        sport: data.sport as Sport,
        status: data.status as GameStatus,
        visibility: data.visibility as GameVisibility,
        startsAt: data.startsAt,
        endsAt: data.endsAt,
        maxPlayers: data.maxPlayers,
        minPlayers: data.minPlayers,
        skillLevel: data.skillLevel as SkillLevel | undefined,
        notes: data.notes,
        isRecurring: data.isRecurring,
        escalatesAt: data.escalatesAt,
        organizerId: data.organizerId,
        venueId: data.venueId,
        communityId: data.communityId,
      },
      include: {
        venue: {
          select: {
            id: true,
            name: true,
            address: true,
            latitude: true,
            longitude: true,
            surfaceType: true,
            capacity: true,
            verified: true,
          },
        },
        organizer: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        community: {
          select: {
            id: true,
            name: true,
            slug: true,
            sport: true,
            avatarUrl: true,
            _count: {
              select: {
                memberships: true,
              },
            },
          },
        },
        attendances: {
          where: {
            status: { not: 'DECLINED' },
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: {
            joinedAt: 'asc',
          },
        },
        _count: {
          select: {
            attendances: {
              where: {
                status: { in: ['CONFIRMED', 'PENDING_CONFIRMATION'] },
              },
            },
          },
        },
      },
    });
  }

  findBySlug(slug: string) {
    return this.prisma.game.findUnique({
      where: { slug },
      include: {
        venue: {
          select: {
            id: true,
            name: true,
            address: true,
            latitude: true,
            longitude: true,
            surfaceType: true,
            capacity: true,
            verified: true,
          },
        },
        organizer: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
        community: {
          select: {
            id: true,
            name: true,
            slug: true,
            sport: true,
            avatarUrl: true,
            _count: {
              select: {
                memberships: true,
              },
            },
          },
        },
        attendances: {
          where: {
            status: { not: 'DECLINED' },
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: {
            joinedAt: 'asc',
          },
        },
        _count: {
          select: {
            attendances: {
              where: {
                status: { in: ['CONFIRMED', 'PENDING_CONFIRMATION'] },
              },
            },
          },
        },
      },
    });
  }

  createAttendance(
    tx: Prisma.TransactionClient,
    data: {
      userId: string;
      gameId: string;
      status: string;
      isPreConfirmed: boolean;
      respondedAt: Date | null;
    },
  ) {
    return tx.attendance.create({
      data: {
        userId: data.userId,
        gameId: data.gameId,
        status: data.status as AttendanceStatus,
        isPreConfirmed: data.isPreConfirmed,
        respondedAt: data.respondedAt,
      },
    });
  }

  updateStatus(gameId: string, status: string) {
    return this.prisma.game.update({
      where: { id: gameId },
      data: { status: status as GameStatus },
    });
  }

  findAttendance(gameId: string, userId: string) {
    return this.prisma.attendance.findUnique({
      where: {
        userId_gameId: { userId, gameId },
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatarUrl: true,
          },
        },
      },
    });
  }
}
