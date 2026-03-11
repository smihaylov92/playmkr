import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersRepository } from './users.repository';

describe('UsersService', () => {
  let service: UsersService;
  let repository: jest.Mocked<UsersRepository>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: UsersRepository,
          useValue: {
            findById: jest.fn(),
            findByEmail: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get(UsersService);
    repository = module.get(UsersRepository);
  });

  describe('findById', () => {
    it('should return user if found', async () => {
      const mockUser = { id: 'user-1', email: 'test@example.com', name: 'Test User' };
      repository.findById.mockResolvedValue(mockUser as never);

      const result = await service.findById('user-1');

      expect(repository.findById).toHaveBeenCalledWith('user-1');
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException if user not found', async () => {
      repository.findById.mockResolvedValue(null);

      await expect(service.findById('nonexistent')).rejects.toThrow(NotFoundException);
      await expect(service.findById('nonexistent')).rejects.toThrow('User not found');
    });
  });

  describe('findByEmail', () => {
    it('should return user if found', async () => {
      const mockUser = { id: 'user-1', email: 'test@example.com', name: 'Test User' };
      repository.findByEmail.mockResolvedValue(mockUser as never);

      const result = await service.findByEmail('test@example.com');

      expect(repository.findByEmail).toHaveBeenCalledWith('test@example.com');
      expect(result).toEqual(mockUser);
    });

    it('should normalize email to lowercase', async () => {
      const mockUser = { id: 'user-1', email: 'test@example.com', name: 'Test User' };
      repository.findByEmail.mockResolvedValue(mockUser as never);

      await service.findByEmail('Test@EXAMPLE.COM');

      expect(repository.findByEmail).toHaveBeenCalledWith('test@example.com');
    });

    it('should trim whitespace from email', async () => {
      const mockUser = { id: 'user-1', email: 'test@example.com', name: 'Test User' };
      repository.findByEmail.mockResolvedValue(mockUser as never);

      await service.findByEmail('  test@example.com  ');

      expect(repository.findByEmail).toHaveBeenCalledWith('test@example.com');
    });

    it('should return null if user not found', async () => {
      repository.findByEmail.mockResolvedValue(null);

      const result = await service.findByEmail('nonexistent@example.com');

      expect(result).toBeNull();
    });
  });

  describe('findOrCreateByEmail', () => {
    it('should return existing user if found', async () => {
      const mockUser = { id: 'user-1', email: 'existing@example.com', name: 'Existing User' };
      repository.findByEmail.mockResolvedValue(mockUser as never);

      const result = await service.findOrCreateByEmail('existing@example.com');

      expect(repository.findByEmail).toHaveBeenCalledWith('existing@example.com');
      expect(repository.create).not.toHaveBeenCalled();
      expect(result).toEqual(mockUser);
    });

    it('should create new user if not found', async () => {
      const email = 'newuser@example.com';
      const mockNewUser = { id: 'new-user-1', email, name: 'newuser' };

      repository.findByEmail.mockResolvedValue(null);
      repository.create.mockResolvedValue(mockNewUser as never);

      const result = await service.findOrCreateByEmail(email);

      expect(repository.findByEmail).toHaveBeenCalledWith(email);
      expect(repository.create).toHaveBeenCalledWith({
        email,
        name: 'newuser', // Derived from email prefix
      });
      expect(result).toEqual(mockNewUser);
    });

    it('should normalize email to lowercase before checking', async () => {
      const mockUser = { id: 'user-1', email: 'test@example.com', name: 'Test User' };
      repository.findByEmail.mockResolvedValue(mockUser as never);

      await service.findOrCreateByEmail('Test@EXAMPLE.COM');

      expect(repository.findByEmail).toHaveBeenCalledWith('test@example.com');
    });

    it('should trim email before checking', async () => {
      const mockUser = { id: 'user-1', email: 'test@example.com', name: 'Test User' };
      repository.findByEmail.mockResolvedValue(mockUser as never);

      await service.findOrCreateByEmail('  test@example.com  ');

      expect(repository.findByEmail).toHaveBeenCalledWith('test@example.com');
    });

    it('should derive name from email prefix when creating new user', async () => {
      const email = 'john.doe@example.com';
      const mockNewUser = { id: 'new-user', email, name: 'john.doe' };

      repository.findByEmail.mockResolvedValue(null);
      repository.create.mockResolvedValue(mockNewUser as never);

      await service.findOrCreateByEmail(email);

      expect(repository.create).toHaveBeenCalledWith({
        email,
        name: 'john.doe',
      });
    });
  });

  describe('createUser', () => {
    it('should create user with provided data', async () => {
      const data = { email: 'new@example.com', name: 'New User' };
      const mockUser = { id: 'new-user', email: 'new@example.com', name: 'New User' };

      repository.create.mockResolvedValue(mockUser as never);

      const result = await service.createUser(data);

      expect(repository.create).toHaveBeenCalledWith({
        email: 'new@example.com',
        name: 'New User',
      });
      expect(result).toEqual(mockUser);
    });

    it('should normalize email to lowercase', async () => {
      const data = { email: 'New@EXAMPLE.COM', name: 'New User' };
      const mockUser = { id: 'new-user', email: 'new@example.com', name: 'New User' };

      repository.create.mockResolvedValue(mockUser as never);

      await service.createUser(data);

      expect(repository.create).toHaveBeenCalledWith({
        email: 'new@example.com',
        name: 'New User',
      });
    });

    it('should trim email and name', async () => {
      const data = { email: '  new@example.com  ', name: '  New User  ' };
      const mockUser = { id: 'new-user', email: 'new@example.com', name: 'New User' };

      repository.create.mockResolvedValue(mockUser as never);

      await service.createUser(data);

      expect(repository.create).toHaveBeenCalledWith({
        email: 'new@example.com',
        name: 'New User',
      });
    });
  });

  describe('update', () => {
    it('should update user with provided data', async () => {
      const id = 'user-1';
      const data = { name: 'Updated Name', city: 'New City' };
      const mockUpdatedUser = { id, email: 'test@example.com', name: 'Updated Name', city: 'New City' };

      repository.update.mockResolvedValue(mockUpdatedUser as never);

      const result = await service.update(id, data);

      expect(repository.update).toHaveBeenCalledWith(id, data);
      expect(result).toEqual(mockUpdatedUser);
    });

    it('should update only name if city not provided', async () => {
      const id = 'user-1';
      const data = { name: 'Updated Name', city: 'New York' };
      const mockUpdatedUser = { id, email: 'test@example.com', name: 'Updated Name', city: 'New York' };

      repository.update.mockResolvedValue(mockUpdatedUser as never);

      const result = await service.update(id, data);

      expect(repository.update).toHaveBeenCalledWith(id, data);
      expect(result).toEqual(mockUpdatedUser);
    });
  });
});
