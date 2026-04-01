import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginationDto, PaginatedResult, paginate } from '../../common/dto/pagination.dto';
import { CreateTableDto, UpdateTableDto } from './dto/table.dto';
import { RestaurantTable, TableStatus } from './entities/table.entity';

@Injectable()
export class TablesService {
  constructor(
    @InjectRepository(RestaurantTable)
    private readonly tableRepository: Repository<RestaurantTable>,
  ) {}

  async findAll(pagination: PaginationDto): Promise<PaginatedResult<RestaurantTable>> {
    const [items, total] = await this.tableRepository.findAndCount({
      order: { number: 'ASC' },
      skip: pagination.skip,
      take: pagination.limit,
    });
    return paginate(items, total, pagination);
  }

  async findAllAvailable(): Promise<RestaurantTable[]> {
    return this.tableRepository.find({
      where: { status: TableStatus.AVAILABLE },
      order: { number: 'ASC' },
    });
  }

  async findOne(id: string): Promise<RestaurantTable> {
    const table = await this.tableRepository.findOne({ where: { id } });
    if (!table) throw new NotFoundException('Table not found');
    return table;
  }

  async create(dto: CreateTableDto): Promise<RestaurantTable> {
    const existing = await this.tableRepository.findOne({
      where: { number: dto.number },
    });
    if (existing) throw new ConflictException(`Table number ${dto.number} already exists`);

    const table = this.tableRepository.create(dto);
    return this.tableRepository.save(table);
  }

  async update(id: string, dto: UpdateTableDto): Promise<RestaurantTable> {
    const table = await this.findOne(id);
    Object.assign(table, dto);
    return this.tableRepository.save(table);
  }

  async updateStatus(id: string, status: TableStatus): Promise<RestaurantTable> {
    const table = await this.findOne(id);
    table.status = status;
    return this.tableRepository.save(table);
  }

  async remove(id: string): Promise<void> {
    const table = await this.findOne(id);
    await this.tableRepository.remove(table);
  }
}
