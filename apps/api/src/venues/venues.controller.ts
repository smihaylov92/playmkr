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
import { VenuesService } from './venues.service';
import {
  createVenueSchema,
  type CreateVenueInput,
} from '@playmkr/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe';

@Controller('venues')
export class VenuesController {
  constructor(private readonly venuesService: VenuesService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  @UsePipes(new ZodValidationPipe(createVenueSchema))
  create(
    @Request() req: { user: { id: string } },
    @Body() dto: CreateVenueInput,
  ) {
    return this.venuesService.create(req.user.id, dto);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  findById(@Param('id') id: string) {
    return this.venuesService.findById(id);
  }
}
