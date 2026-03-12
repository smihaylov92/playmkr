import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class VenuesRepository {
  constructor(private readonly prisma: PrismaService) {}

  create(data: {
    name: string;
    address: string;
    latitude?: number;
    longitude?: number;
    surfaceType?: string;
    capacity?: number;
    createdById: string;
  }) {
    return this.prisma.venue.create({
      data,
      select: {
        id: true,
        name: true,
        address: true,
        latitude: true,
        longitude: true,
        surfaceType: true,
        capacity: true,
        verified: true,
      },
    });
  }

  findById(id: string) {
    return this.prisma.venue.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        address: true,
        latitude: true,
        longitude: true,
        surfaceType: true,
        capacity: true,
        verified: true,
      },
    });
  }
}
