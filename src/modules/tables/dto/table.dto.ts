import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';
import { TableStatus } from '../entities/table.entity';

export class CreateTableDto {
  @ApiProperty({ example: 1, description: 'Table number' })
  @IsInt()
  @Min(1)
  number: number;

  @ApiProperty({ example: 4, description: 'Seating capacity' })
  @IsInt()
  @Min(1)
  capacity: number;

  @ApiPropertyOptional({ example: 'Patio', description: 'Table location' })
  @IsString()
  @IsOptional()
  location?: string;
}

export class UpdateTableDto {
  @ApiPropertyOptional({ example: 6, description: 'Seating capacity' })
  @IsInt()
  @Min(1)
  @IsOptional()
  capacity?: number;

  @ApiPropertyOptional({ enum: TableStatus, example: TableStatus.AVAILABLE })
  @IsEnum(TableStatus)
  @IsOptional()
  status?: TableStatus;

  @ApiPropertyOptional({ example: 'Main Dining' })
  @IsString()
  @IsOptional()
  location?: string;
}
