import { Injectable } from '@nestjs/common';
import { type Sport } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CommunitiesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: {
    name: string;
    slug: string;
    sport?: string;
    description?: string;
    ownerId: string;
  }) {
    const { ownerId, sport, ...rest } = data;
    return this.prisma.community.create({
      data: {
        ...rest,
        sport: sport as Sport | undefined,
        memberships: {
          create: {
            userId: ownerId,
            role: 'OWNER',
          },
        },
      },
      include: {
        memberships: { include: { user: true } },
      },
    });
  }

  findBySlug(slug: string) {
    return this.prisma.community.findUnique({
      where: { slug },
      include: {
        memberships: {
          include: {
            user: {
              select: { id: true, name: true, avatarUrl: true },
            },
          },
          orderBy: { joinedAt: 'asc' },
        },
        games: {
          where: {
            startsAt: { gte: new Date() },
            status: { in: ['OPEN', 'FULL'] },
          },
          orderBy: { startsAt: 'asc' },
          take: 10,
          include: {
            venue: {
              select: { id: true, name: true, address: true, surfaceType: true },
            },
            organizer: {
              select: { id: true, name: true, avatarUrl: true },
            },
            _count: {
              select: {
                attendances: { where: { status: { in: ['CONFIRMED', 'PENDING_CONFIRMATION'] } } },
              },
            },
          },
        },
        _count: { select: { memberships: true } },
      },
    });
  }

  findByInviteCode(code: string) {
    return this.prisma.community.findUnique({
      where: { inviteCode: code },
      include: {
        _count: { select: { memberships: true } },
      },
    });
  }

  findUserCommunities(userId: string) {
    return this.prisma.community.findMany({
      where: {
        memberships: { some: { userId } },
      },
      include: {
        _count: { select: { memberships: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  addMember(communityId: string, userId: string) {
    return this.prisma.communityMember.create({
      data: { communityId, userId },
    });
  }

  async isMember(communityId: string, userId: string): Promise<boolean> {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });
    return !!member;
  }

  async getMemberRole(communityId: string, userId: string) {
    const member = await this.prisma.communityMember.findUnique({
      where: { userId_communityId: { userId, communityId } },
    });
    return member?.role ?? null;
  }

  updateInviteCode(communityId: string, inviteCode: string) {
    return this.prisma.community.update({
      where: { id: communityId },
      data: { inviteCode },
    });
  }

  countUserOwnedCommunities(userId: string) {
    return this.prisma.community.count({
      where: {
        memberships: { some: { userId, role: 'OWNER' } },
      },
    });
  }

  update(id: string, data: {
    name?: string;
    sport?: string | null;
    description?: string | null;
  }) {
    return this.prisma.community.update({
      where: { id },
      data: {
        ...data,
        sport: data.sport as Sport | null | undefined,
      },
      include: {
        memberships: {
          include: {
            user: {
              select: { id: true, name: true, avatarUrl: true },
            },
          },
          orderBy: { joinedAt: 'asc' },
        },
        _count: { select: { memberships: true } },
      },
    });
  }

  async hasGames(id: string): Promise<boolean> {
    const count = await this.prisma.game.count({ where: { communityId: id } });
    return count > 0;
  }

  remove(id: string) {
    return this.prisma.community.delete({ where: { id } });
  }
}
