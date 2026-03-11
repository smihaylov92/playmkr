import { Body, Controller, Get, Patch, Request, UseGuards, UsePipes } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { UsersService } from './users.service';
import { updateUserSchema, type UpdateUserInput } from '@playmkr/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  getMe(@Request() req: { user: { id: string } }) {
    return this.usersService.findById(req.user.id);
  }

  @Patch('me')
  @UsePipes(new ZodValidationPipe(updateUserSchema))
  updateMe(
    @Request() req: { user: { id: string } },
    @Body() dto: UpdateUserInput,
  ) {
    return this.usersService.update(req.user.id, dto);
  }
}
