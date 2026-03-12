import {
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AttendanceService } from './attendance.service';

@Controller('games')
export class AttendanceController {
  constructor(private readonly attendanceService: AttendanceService) {}

  @Post(':slug/attend')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  join(
    @Param('slug') slug: string,
    @Request() req: { user: { id: string } },
  ) {
    return this.attendanceService.join(slug, req.user.id);
  }

  @Delete(':slug/attend')
  @UseGuards(JwtAuthGuard)
  leave(
    @Param('slug') slug: string,
    @Request() req: { user: { id: string } },
  ) {
    return this.attendanceService.leave(slug, req.user.id);
  }

  @Delete(':slug/attend/:userId')
  @UseGuards(JwtAuthGuard)
  removePlayer(
    @Param('slug') slug: string,
    @Param('userId') userId: string,
    @Request() req: { user: { id: string } },
  ) {
    return this.attendanceService.removePlayer(slug, req.user.id, userId);
  }
}
