import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Request,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CommunitiesService } from './communities.service';
import {
  createCommunitySchema,
  updateCommunitySchema,
  joinCommunitySchema,
  type CreateCommunityInput,
  type UpdateCommunityInput,
  type JoinCommunityInput,
} from '@playmkr/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe';

@Controller('communities')
export class CommunitiesController {
  constructor(private readonly communitiesService: CommunitiesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ZodValidationPipe(createCommunitySchema))
  create(
    @Request() req: { user: { id: string } },
    @Body() dto: CreateCommunityInput,
  ) {
    return this.communitiesService.create(req.user.id, dto);
  }

  @Get('my')
  @UseGuards(JwtAuthGuard)
  findMyCommunities(@Request() req: { user: { id: string } }) {
    return this.communitiesService.findUserCommunities(req.user.id);
  }

  // --- Public invite endpoints (no auth required) ---

  @Get('join/:inviteCode/info')
  @Throttle({ default: { ttl: 60_000, limit: 10 } })
  getInviteInfo(@Param('inviteCode') inviteCode: string) {
    return this.communitiesService.getInviteInfo(inviteCode);
  }

  @Post('join/:inviteCode')
  @Throttle({ default: { ttl: 60_000, limit: 5 } })
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ZodValidationPipe(joinCommunitySchema))
  joinByInviteCode(
    @Param('inviteCode') inviteCode: string,
    @Body() dto: JoinCommunityInput,
  ) {
    return this.communitiesService.joinByInviteCode(inviteCode, dto);
  }

  // --- Authenticated community routes ---

  @Get(':slug')
  @UseGuards(JwtAuthGuard)
  findBySlug(@Param('slug') slug: string) {
    return this.communitiesService.findBySlug(slug);
  }

  @Patch(':slug')
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ZodValidationPipe(updateCommunitySchema))
  update(
    @Param('slug') slug: string,
    @Request() req: { user: { id: string } },
    @Body() dto: UpdateCommunityInput,
  ) {
    return this.communitiesService.update(slug, req.user.id, dto);
  }

  @Delete(':slug')
  @UseGuards(JwtAuthGuard)
  remove(
    @Param('slug') slug: string,
    @Request() req: { user: { id: string } },
  ) {
    return this.communitiesService.remove(slug, req.user.id);
  }

  @Post(':slug/invite')
  @UseGuards(JwtAuthGuard)
  generateInviteLink(
    @Param('slug') slug: string,
    @Request() req: { user: { id: string } },
  ) {
    return this.communitiesService.generateInviteLink(slug, req.user.id);
  }
}
