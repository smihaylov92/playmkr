import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { nanoid } from 'nanoid';
import { GamesRepository } from './games.repository';
import { VenuesService } from '../venues/venues.service';
import { CommunitiesService } from '../communities/communities.service';
import { PrismaService } from '../prisma/prisma.service';
import type { CreateGameInput } from '@playmkr/shared';

@Injectable()
export class GamesService {
  constructor(
    private readonly gamesRepository: GamesRepository,
    private readonly venuesService: VenuesService,
    private readonly communitiesService: CommunitiesService,
    private readonly prisma: PrismaService,
  ) {}

  async create(userId: string, dto: CreateGameInput) {
    // Validate startsAt is at least 30 minutes in the future
    const startsAt = new Date(dto.startsAt);
    const minStartTime = new Date(Date.now() + 30 * 60 * 1000);
    if (startsAt < minStartTime) {
      throw new BadRequestException('Game must start at least 30 minutes in the future');
    }

    // Verify venue exists
    await this.venuesService.findById(dto.venueId);

    // If communityId provided, verify membership
    if (dto.communityId) {
      const isMember = await this.communitiesService.isMember(dto.communityId, userId);
      if (!isMember) {
        throw new ForbiddenException('You must be a member of this community');
      }
    }

    // Deduplicate preConfirmUserIds and remove organizer if present
    const uniquePreConfirmIds = [...new Set(dto.preConfirmUserIds)]
      .filter((id) => id !== userId);

    // Validate preConfirmUserIds are community members (if community game)
    if (dto.communityId && uniquePreConfirmIds.length > 0) {
      const membershipChecks = await Promise.all(
        uniquePreConfirmIds.map((id) =>
          this.communitiesService.isMember(dto.communityId!, id),
        ),
      );
      const invalidIds = uniquePreConfirmIds.filter((_, i) => !membershipChecks[i]);
      if (invalidIds.length > 0) {
        throw new BadRequestException(
          `Some pre-confirmed users are not members of this community`,
        );
      }
    }

    // Calculate total attendees
    const totalAttendees = (dto.includeOrganizer ? 1 : 0) + uniquePreConfirmIds.length;
    if (totalAttendees > dto.maxPlayers) {
      throw new BadRequestException('Pre-confirmed players exceed maxPlayers');
    }

    // Generate slug
    const slug = `${dto.sport.toLowerCase()}-${nanoid(8)}`;

    // Determine escalatesAt
    let escalatesAt: Date | undefined;
    if (dto.visibility === 'COMMUNITY_ONLY' && dto.communityId) {
      const escalateHours = 24;
      escalatesAt = new Date(startsAt.getTime() - escalateHours * 60 * 60 * 1000);
    }

    // Create game and attendances in a transaction
    await this.prisma.$transaction(async (tx) => {
      // Create game
      const game = await this.gamesRepository.create(tx, {
        slug,
        sport: dto.sport,
        status: totalAttendees === dto.maxPlayers ? 'FULL' : 'OPEN',
        visibility: dto.visibility,
        startsAt,
        endsAt: dto.endsAt ? new Date(dto.endsAt) : undefined,
        maxPlayers: dto.maxPlayers,
        minPlayers: dto.minPlayers,
        skillLevel: dto.skillLevel,
        notes: dto.notes,
        isRecurring: false,
        escalatesAt,
        organizerId: userId,
        venueId: dto.venueId,
        communityId: dto.communityId,
      });

      // Add organizer if requested
      if (dto.includeOrganizer) {
        await this.gamesRepository.createAttendance(tx, {
          userId,
          gameId: game.id,
          status: 'CONFIRMED',
          isPreConfirmed: false,
          respondedAt: new Date(),
        });
      }

      // Add pre-confirmed users
      for (const preConfirmUserId of uniquePreConfirmIds) {
        await this.gamesRepository.createAttendance(tx, {
          userId: preConfirmUserId,
          gameId: game.id,
          status: 'PENDING_CONFIRMATION',
          isPreConfirmed: true,
          respondedAt: null,
        });
      }

      return game;
    });

    // Fetch and return full game detail
    return this.findBySlug(slug, userId);
  }

  async findBySlug(slug: string, userId?: string) {
    const game = await this.gamesRepository.findBySlug(slug);
    if (!game) {
      throw new NotFoundException('Game not found');
    }

    // Check access for community-only games
    if (game.visibility === 'COMMUNITY_ONLY') {
      if (!userId) {
        throw new NotFoundException('Game not found');
      }

      if (game.communityId) {
        const isMember = await this.communitiesService.isMember(game.communityId, userId);
        if (!isMember) {
          throw new NotFoundException('Game not found');
        }
      }
    }

    // Find user's attendance (including DECLINED which are filtered from main list)
    let myAttendance = null;
    if (userId) {
      const attendance = await this.gamesRepository.findAttendance(game.id, userId);
      if (attendance) {
        myAttendance = {
          id: attendance.id,
          status: attendance.status,
          isPreConfirmed: attendance.isPreConfirmed,
          respondedAt: attendance.respondedAt?.toISOString() ?? null,
          plusOnes: attendance.plusOnes,
          user: attendance.user,
          teamId: attendance.teamId,
        };
      }
    }

    // Build response
    return {
      id: game.id,
      slug: game.slug,
      sport: game.sport,
      status: game.status,
      visibility: game.visibility,
      startsAt: game.startsAt.toISOString(),
      endsAt: game.endsAt?.toISOString() ?? null,
      maxPlayers: game.maxPlayers,
      minPlayers: game.minPlayers,
      skillLevel: game.skillLevel,
      notes: game.notes,
      isRecurring: game.isRecurring,
      escalatesAt: game.escalatesAt?.toISOString() ?? null,
      confirmedCount: game._count.attendances,
      venue: game.venue,
      organizer: game.organizer,
      community: game.community
        ? {
            id: game.community.id,
            name: game.community.name,
            slug: game.community.slug,
            sport: game.community.sport,
            avatarUrl: game.community.avatarUrl,
            memberCount: game.community._count.memberships,
          }
        : null,
      attendances: game.attendances.map((a) => ({
        id: a.id,
        status: a.status,
        isPreConfirmed: a.isPreConfirmed,
        respondedAt: a.respondedAt?.toISOString() ?? null,
        plusOnes: a.plusOnes,
        user: a.user,
        teamId: a.teamId,
      })),
      myAttendance,
      teams: [], // TODO: implement team balancing
      createdAt: game.createdAt.toISOString(),
    };
  }
}
