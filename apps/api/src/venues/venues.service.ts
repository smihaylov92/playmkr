import { Injectable, NotFoundException } from '@nestjs/common';
import { VenuesRepository } from './venues.repository';
import type { CreateVenueInput } from '@playmkr/shared';

@Injectable()
export class VenuesService {
  constructor(private readonly venuesRepository: VenuesRepository) {}

  async create(userId: string, dto: CreateVenueInput) {
    return this.venuesRepository.create({
      ...dto,
      createdById: userId,
    });
  }

  async findById(id: string) {
    const venue = await this.venuesRepository.findById(id);
    if (!venue) throw new NotFoundException('Venue not found');
    return venue;
  }
}
