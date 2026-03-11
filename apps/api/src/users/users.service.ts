import { Injectable, NotFoundException } from '@nestjs/common';
import { UsersRepository } from './users.repository';
import type { UpdateUserInput } from '@playmkr/shared';

@Injectable()
export class UsersService {
  constructor(private readonly usersRepository: UsersRepository) {}

  async findById(id: string) {
    const user = await this.usersRepository.findById(id);
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findOrCreateByEmail(email: string) {
    const normalized = email.toLowerCase().trim();
    const existing = await this.usersRepository.findByEmail(normalized);
    if (existing) return existing;

    const name = normalized.split('@')[0];
    return this.usersRepository.create({ email: normalized, name });
  }

  async findByEmail(email: string) {
    return this.usersRepository.findByEmail(email.toLowerCase().trim());
  }

  async createUser(data: { email: string; name: string }) {
    return this.usersRepository.create({
      email: data.email.toLowerCase().trim(),
      name: data.name.trim(),
    });
  }

  async update(id: string, data: UpdateUserInput) {
    return this.usersRepository.update(id, data);
  }
}
