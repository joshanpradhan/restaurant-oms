import { ConflictException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { MenuCategory } from './entities/menu-category.entity';
import { MenuItem } from './entities/menu-item.entity';
import { MenuService } from './menu.service';

const mockCategory: MenuCategory = {
  id: 'cat-1',
  name: 'Burgers',
  description: 'All burgers',
  sortOrder: 1,
  isActive: true,
  items: [],
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockItem: MenuItem = {
  id: 'item-1',
  name: 'Classic Burger',
  description: 'Beef patty',
  price: 12.99,
  category: mockCategory,
  imageUrl: '',
  allergens: '',
  isAvailable: true,
  isFeatured: false,
  prepTimeMinutes: 15,
  orderItems: [],
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('MenuService', () => {
  let service: MenuService;

  const mockCategoryRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
  };

  const mockItemRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    remove: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MenuService,
        { provide: getRepositoryToken(MenuCategory), useValue: mockCategoryRepo },
        { provide: getRepositoryToken(MenuItem), useValue: mockItemRepo },
      ],
    }).compile();

    service = module.get<MenuService>(MenuService);
  });

  describe('createCategory', () => {
    it('should create a category successfully', async () => {
      mockCategoryRepo.findOne.mockResolvedValue(null);
      mockCategoryRepo.create.mockReturnValue(mockCategory);
      mockCategoryRepo.save.mockResolvedValue(mockCategory);

      const result = await service.createCategory({ name: 'Burgers' });
      expect(result).toEqual(mockCategory);
    });

    it('should throw ConflictException for duplicate name', async () => {
      mockCategoryRepo.findOne.mockResolvedValue(mockCategory);
      await expect(service.createCategory({ name: 'Burgers' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findItem', () => {
    it('should return item by id', async () => {
      mockItemRepo.findOne.mockResolvedValue(mockItem);
      const result = await service.findItem('item-1');
      expect(result).toEqual(mockItem);
    });

    it('should throw NotFoundException if item missing', async () => {
      mockItemRepo.findOne.mockResolvedValue(null);
      await expect(service.findItem('bad-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('createItem', () => {
    it('should throw NotFoundException if category not found', async () => {
      mockCategoryRepo.findOne.mockResolvedValue(null);
      await expect(
        service.createItem({
          name: 'Burger',
          price: 10,
          categoryId: 'bad-cat',
        }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should create item when category is valid', async () => {
      mockCategoryRepo.findOne.mockResolvedValue(mockCategory);
      mockItemRepo.create.mockReturnValue(mockItem);
      mockItemRepo.save.mockResolvedValue(mockItem);

      const result = await service.createItem({
        name: 'Classic Burger',
        price: 12.99,
        categoryId: 'cat-1',
      });
      expect(result).toEqual(mockItem);
    });
  });
});
