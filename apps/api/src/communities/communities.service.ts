import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { nanoid } from 'nanoid';
import slugify from 'slugify';
import { CommunitiesRepository } from './communities.repository';
import { UsersService } from '../users/users.service';
import { ConfigService } from '@nestjs/config';
import { LIMITS } from '@playmkr/shared';
import type {
  CreateCommunityInput,
  UpdateCommunityInput,
  JoinCommunityInput,
} from '@playmkr/shared';

@Injectable()
export class CommunitiesService {
  constructor(
    private readonly communitiesRepository: CommunitiesRepository,
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async create(userId: string, dto: CreateCommunityInput) {
    const ownedCount = await this.communitiesRepository.countUserOwnedCommunities(userId);
    if (ownedCount >= LIMITS.MAX_COMMUNITIES_OWNED) {
      throw new BadRequestException(
        `You can own at most ${LIMITS.MAX_COMMUNITIES_OWNED} communities`,
      );
    }

    const baseSlug = slugify(dto.name, { lower: true, strict: true });
    const slug = `${baseSlug}-${nanoid(8)}`;

    return this.communitiesRepository.create({
      name: dto.name,
      slug,
      sport: dto.sport,
      description: dto.description,
      ownerId: userId,
    });
  }

  async findBySlug(slug: string) {
    const community = await this.communitiesRepository.findBySlug(slug);
    if (!community) throw new NotFoundException('Community not found');

    const upcomingGames = (community.games ?? []).map((game) => ({
      id: game.id,
      slug: game.slug,
      sport: game.sport,
      status: game.status,
      visibility: game.visibility,
      startsAt: game.startsAt.toISOString(),
      maxPlayers: game.maxPlayers,
      confirmedCount: game._count.attendances,
      venue: game.venue,
      organizer: game.organizer,
      community: {
        id: community.id,
        name: community.name,
        slug: community.slug,
        sport: community.sport,
        avatarUrl: community.avatarUrl,
        memberCount: community._count.memberships,
      },
    }));

    return {
      ...community,
      memberCount: community._count.memberships,
      upcomingGames,
    };
  }

  async findUserCommunities(userId: string) {
    return this.communitiesRepository.findUserCommunities(userId);
  }

  async generateInviteLink(slug: string, userId: string) {
    const community = await this.findBySlug(slug);

    const role = await this.communitiesRepository.getMemberRole(community.id, userId);
    if (role !== 'OWNER' && role !== 'ADMIN') {
      throw new ForbiddenException('Only owners and admins can generate invite links');
    }

    const inviteCode = community.inviteCode ?? nanoid(12);
    if (!community.inviteCode) {
      await this.communitiesRepository.updateInviteCode(community.id, inviteCode);
    }

    const appUrl = this.config.get<string>('APP_URL', 'http://localhost:3000');
    return {
      inviteCode,
      inviteUrl: `${appUrl}/communities/join/${inviteCode}`,
    };
  }

  async getInviteInfo(inviteCode: string) {
    const community = await this.communitiesRepository.findByInviteCode(inviteCode);
    if (!community) throw new NotFoundException('Invalid invite code');

    return {
      name: community.name,
      sport: community.sport,
      memberCount: community._count.memberships,
    };
  }

  async joinByInviteCode(inviteCode: string, dto: JoinCommunityInput) {
    const community = await this.communitiesRepository.findByInviteCode(inviteCode);
    if (!community) throw new NotFoundException('Invalid invite code');

    const normalizedEmail = dto.email.toLowerCase().trim();

    // Check if user already exists
    const existingUser = await this.usersService.findByEmail(normalizedEmail);
    if (existingUser) {
      // Check if already a member
      const alreadyMember = await this.communitiesRepository.isMember(
        community.id,
        existingUser.id,
      );
      if (alreadyMember) throw new ConflictException('Already a member of this community');

      // Existing user must log in first — don't issue JWT without auth
      throw new ConflictException(
        'An account with this email already exists. Please log in first, then use the invite link.',
      );
    }

    // Create new user and add to community
    const user = await this.usersService.createUser({
      email: normalizedEmail,
      name: dto.name.trim(),
    });

    try {
      await this.communitiesRepository.addMember(community.id, user.id);
    } catch (error: unknown) {
      // Handle race condition: unique constraint violation on (userId, communityId)
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as { code: string }).code === 'P2002'
      ) {
        throw new ConflictException('Already a member of this community');
      }
      throw error;
    }

    // Only issue JWT for newly created users
    const accessToken = this.jwtService.sign({ sub: user.id, email: user.email });

    return {
      accessToken,
      communitySlug: community.slug,
      communityName: community.name,
    };
  }

  async update(slug: string, userId: string, dto: UpdateCommunityInput) {
    const community = await this.findBySlug(slug);

    const role = await this.communitiesRepository.getMemberRole(community.id, userId);
    if (role !== 'OWNER' && role !== 'ADMIN') {
      throw new ForbiddenException('Only owners and admins can edit a community');
    }

    return this.communitiesRepository.update(community.id, dto);
  }

  async remove(slug: string, userId: string) {
    const community = await this.findBySlug(slug);

    const role = await this.communitiesRepository.getMemberRole(community.id, userId);
    if (role !== 'OWNER') {
      throw new ForbiddenException('Only the owner can delete a community');
    }

    const hasGames = await this.communitiesRepository.hasGames(community.id);
    if (hasGames) {
      throw new BadRequestException(
        'Cannot delete a community that has games. Remove all games first.',
      );
    }

    await this.communitiesRepository.remove(community.id);
    return { deleted: true };
  }

  async isMember(communityId: string, userId: string): Promise<boolean> {
    return this.communitiesRepository.isMember(communityId, userId);
  }
}
