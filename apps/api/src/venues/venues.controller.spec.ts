import { Test, TestingModule } from '@nestjs/testing';
import { VenuesController } from './venues.controller';
import { VenuesService } from './venues.service';

describe('VenuesController', () => {
  let controller: VenuesController;
  let service: jest.Mocked<VenuesService>;

  const mockUser = { user: { id: 'user-1' } };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [VenuesController],
      providers: [
        {
          provide: VenuesService,
          useValue: {
            create: jest.fn(),
            findById: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get(VenuesController);
    service = module.get(VenuesService);
  });

  describe('create', () => {
    it('should delegate to service with userId and dto', async () => {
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
      service.create.mockResolvedValue(expected as never);

      const result = await controller.create(mockUser, dto);

      expect(service.create).toHaveBeenCalledWith('user-1', dto);
      expect(result).toEqual(expected);
    });

    it('should create venue with minimal fields', async () => {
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
      service.create.mockResolvedValue(expected as never);

      const result = await controller.create(mockUser, dto);

      expect(service.create).toHaveBeenCalledWith('user-1', dto);
      expect(result).toEqual(expected);
    });
  });

  describe('findById', () => {
    it('should delegate to service with venue id', async () => {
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
      service.findById.mockResolvedValue(expected as never);

      const result = await controller.findById('1');

      expect(service.findById).toHaveBeenCalledWith('1');
      expect(result).toEqual(expected);
    });
  });
});
