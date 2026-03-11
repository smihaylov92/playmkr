import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

interface MagicLinkPayload {
  email: string;
  expiresAt: number;
}

@Injectable()
export class MagicLinkService {
  private readonly logger = new Logger(MagicLinkService.name);
  private readonly secret: string;
  private readonly appUrl: string;
  private readonly usedTokens = new Set<string>();

  constructor(private readonly config: ConfigService) {
    this.secret = this.config.getOrThrow<string>('MAGIC_LINK_SECRET');
    this.appUrl = this.config.get<string>('APP_URL', 'http://localhost:3000');
  }

  generateToken(email: string): string {
    const payload: MagicLinkPayload = {
      email,
      expiresAt: Date.now() + 15 * 60 * 1000, // 15 minutes
    };
    const data = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = this.sign(data);
    return `${data}.${signature}`;
  }

  validateToken(token: string): string | null {
    if (this.usedTokens.has(token)) {
      return null;
    }

    const [data, signature] = token.split('.');
    if (!data || !signature) return null;

    const expectedSig = this.sign(data);
    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expectedSig))) {
      return null;
    }

    try {
      const payload: MagicLinkPayload = JSON.parse(
        Buffer.from(data, 'base64url').toString(),
      );
      if (payload.expiresAt < Date.now()) return null;

      this.usedTokens.add(token);
      return payload.email;
    } catch {
      return null;
    }
  }

  getMagicLinkUrl(token: string): string {
    return `${this.appUrl}/verify?token=${token}`;
  }

  private sign(data: string): string {
    return crypto
      .createHmac('sha256', this.secret)
      .update(data)
      .digest('base64url');
  }
}
