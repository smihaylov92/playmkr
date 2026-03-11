import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { MagicLinkService } from './magic-link.service';
import { UsersService } from '../users/users.service';
import type { JwtPayload } from './strategies/jwt.strategy';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly jwtService: JwtService,
    private readonly magicLinkService: MagicLinkService,
    private readonly usersService: UsersService,
  ) {}

  async requestMagicLink(email: string): Promise<void> {
    const token = this.magicLinkService.generateToken(email);
    const url = this.magicLinkService.getMagicLinkUrl(token);

    // In development, log the magic link to console
    this.logger.log(`Magic link for ${email}: ${url}`);

    // TODO: Send email via SMTP in production
  }

  async verifyMagicLink(token: string) {
    const email = this.magicLinkService.validateToken(token);
    if (!email) {
      throw new UnauthorizedException('Invalid or expired magic link');
    }

    const user = await this.usersService.findOrCreateByEmail(email);
    const payload: JwtPayload = { sub: user.id, email: user.email! };
    const accessToken = this.jwtService.sign(payload);

    return { accessToken, user };
  }
}
