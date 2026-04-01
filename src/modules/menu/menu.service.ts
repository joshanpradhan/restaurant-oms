import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationDto, PaginatedResult, paginate } from '../../common/dto/pagination.dto';
import {
  CreateCategoryDto,
  CreateMenuItemDto,
  UpdateCategoryDto,
  UpdateMenuItemDto,
} from './dto/menu.dto';
import { MenuCategory } from './entities/menu-category.entity';
import { MenuItem } from './entities/menu-item.entity';

@Injectable()
export class MenuService {
  constructor(
    @InjectRepository(MenuCategory)
    private readonly categoryRepository: Repository<MenuCategory>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepository: Repository<MenuItem>,
  ) {}

  // ── Categories ────────────────────────────────────────────────────────────

  async findAllCategories(): Promise<MenuCategory[]> {
    return this.categoryRepository.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC', name: 'ASC' },
      relations: ['items'],
    });
  }

  async findCategory(id: string): Promise<MenuCategory> {
    const category = await this.categoryRepository.findOne({
      where: { id },
      relations: ['items'],
    });
    if (!category) throw new NotFoundException('Category not found');
    return category;
  }

  async createCategory(dto: CreateCategoryDto): Promise<MenuCategory> {
    const existing = await this.categoryRepository.findOne({
      where: { name: dto.name },
    });
    if (existing) throw new ConflictException('Category name already exists');

    const category = this.categoryRepository.create(dto);
    return this.categoryRepository.save(category);
  }

  async updateCategory(id: string, dto: UpdateCategoryDto): Promise<MenuCategory> {
    const category = await this.findCategory(id);

    if (dto.name && dto.name !== category.name) {
      const conflict = await this.categoryRepository.findOne({
        where: { name: dto.name },
      });
      if (conflict) throw new ConflictException('Category name already in use');
    }

    Object.assign(category, dto);
    return this.categoryRepository.save(category);
  }

  async removeCategory(id: string): Promise<void> {
    const category = await this.findCategory(id);
    await this.categoryRepository.remove(category);
  }

  // ── Menu Items ────────────────────────────────────────────────────────────

  async findAllItems(
    pagination: PaginationDto,
    categoryId?: string,
  ): Promise<PaginatedResult<MenuItem>> {
    const qb = this.menuItemRepository
      .createQueryBuilder('item')
      .leftJoinAndSelect('item.category', 'category')
      .orderBy('category.sortOrder', 'ASC')
      .addOrderBy('item.name', 'ASC')
      .skip(pagination.skip)
      .take(pagination.limit);

    if (categoryId) {
      qb.where('category.id = :categoryId', { categoryId });
    }

    const [items, total] = await qb.getManyAndCount();
    return paginate(items, total, pagination);
  }

  async findAvailableItems(): Promise<MenuItem[]> {
    return this.menuItemRepository.find({
      where: { isAvailable: true },
      relations: ['category'],
      order: { name: 'ASC' },
    });
  }

  async findItem(id: string): Promise<MenuItem> {
    const item = await this.menuItemRepository.findOne({
      where: { id },
      relations: ['category'],
    });
    if (!item) throw new NotFoundException('Menu item not found');
    return item;
  }

  async createItem(dto: CreateMenuItemDto): Promise<MenuItem> {
    const category = await this.categoryRepository.findOne({
      where: { id: dto.categoryId, isActive: true },
    });
    if (!category) throw new NotFoundException('Category not found or inactive');

    const { categoryId, ...rest } = dto;
    const item = this.menuItemRepository.create({ ...rest, category });
    return this.menuItemRepository.save(item);
  }

  async updateItem(id: string, dto: UpdateMenuItemDto): Promise<MenuItem> {
    const item = await this.findItem(id);

    if (dto.categoryId) {
      const category = await this.categoryRepository.findOne({
        where: { id: dto.categoryId, isActive: true },
      });
      if (!category) throw new NotFoundException('Category not found or inactive');
      item.category = category;
    }

    const { categoryId: _, ...rest } = dto;
    Object.assign(item, rest);
    return this.menuItemRepository.save(item);
  }

  async removeItem(id: string): Promise<void> {
    const item = await this.findItem(id);
    await this.menuItemRepository.remove(item);
  }
}
