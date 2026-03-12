import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { VenuesService } from './venues.service';
import { VenuesRepository } from './venues.repository';

describe('VenuesService', () => {
  let service: VenuesService;
  let repository: jest.Mocked<VenuesRepository>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VenuesService,
        {
          provide: VenuesRepository,
          useValue: {
            create: jest.fn(),
            findById: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(VenuesService);
    repository = module.get(VenuesRepository);
  });

  describe('create', () => {
    it('should create a venue with user ID', async () => {
      const dto = {
        name: 'Central Park',
        address: '123 Park Ave',
        latitude: 40.7128,
        longitude: -74.0060,
        surfaceType: 'grass',
        capacity: 20,
      };
      const expected = {
        id: '1',
        name: 'Central Park',
        address: '123 Park Ave',
        latitude: 40.7128,
        longitude: -74.0060,
        surfaceType: 'grass',
        capacity: 20,
        verified: false,
      };
      repository.create.mockResolvedValue(expected as never);

      const result = await service.create('user-1', dto);

      expect(repository.create).toHaveBeenCalledWith({
        ...dto,
        createdById: 'user-1',
      });
      expect(result).toEqual(expected);
    });

    it('should create a venue with minimal fields', async () => {
      const dto = {
        name: 'Local Field',
        address: '456 Field St',
      };
      const expected = {
        id: '2',
        name: 'Local Field',
        address: '456 Field St',
        latitude: null,
        longitude: null,
        surfaceType: null,
        capacity: null,
        verified: false,
      };
      repository.create.mockResolvedValue(expected as never);

      const result = await service.create('user-2', dto);

      expect(repository.create).toHaveBeenCalledWith({
        ...dto,
        createdById: 'user-2',
      });
      expect(result).toEqual(expected);
    });
  });

  describe('findById', () => {
    it('should return venue when found', async () => {
      const expected = {
        id: '1',
        name: 'Central Park',
        address: '123 Park Ave',
        latitude: 40.7128,
        longitude: -74.0060,
        surfaceType: 'grass',
        capacity: 20,
        verified: false,
      };
      repository.findById.mockResolvedValue(expected as never);

      const result = await service.findById('1');

      expect(repository.findById).toHaveBeenCalledWith('1');
      expect(result).toEqual(expected);
    });

    it('should throw NotFoundException when venue not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(NotFoundException);
      expect(repository.findById).toHaveBeenCalledWith('nonexistent');
    });
  });
});
