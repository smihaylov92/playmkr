import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  create(data: { email: string; name: string }) {
    return this.prisma.user.create({ data });
  }

  update(id: string, data: { name?: string; city?: string }) {
    return this.prisma.user.update({ where: { id }, data });
  }
}
