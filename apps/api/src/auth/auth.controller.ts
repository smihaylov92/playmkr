import { Body, Controller, HttpCode, HttpStatus, Post, UsePipes } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { requestMagicLinkSchema, type RequestMagicLinkInput } from '@playmkr/shared';
import { verifyMagicLinkSchema, type VerifyMagicLinkInput } from '@playmkr/shared';
import { ZodValidationPipe } from '../common/zod-validation.pipe';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('magic-link')
  @Throttle({ default: { ttl: 60_000, limit: 3 } })
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ZodValidationPipe(requestMagicLinkSchema))
  async requestMagicLink(@Body() dto: RequestMagicLinkInput) {
    await this.authService.requestMagicLink(dto.email);
    return { message: 'Magic link sent' };
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @UsePipes(new ZodValidationPipe(verifyMagicLinkSchema))
  async verify(@Body() dto: VerifyMagicLinkInput) {
    return this.authService.verifyMagicLink(dto.token);
  }
}
