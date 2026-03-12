import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Request,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard';
import { GamesService } from './games.service';
import { createGameSchema, type CreateGameInput } from '@playmkr/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe';

@Controller('games')
export class GamesController {
  constructor(private readonly gamesService: GamesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ZodValidationPipe(createGameSchema))
  create(
    @Request() req: { user: { id: string } },
    @Body() dto: CreateGameInput,
  ) {
    return this.gamesService.create(req.user.id, dto);
  }

  @Get(':slug')
  @UseGuards(OptionalJwtAuthGuard)
  findBySlug(
    @Param('slug') slug: string,
    @Request() req: { user?: { id: string } },
  ) {
    return this.gamesService.findBySlug(slug, req.user?.id);
  }
}
