import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Appetizers' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Start your meal with these' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 1, description: 'Display order (lower first)' })
  @IsInt()
  @Min(0)
  @IsOptional()
  sortOrder?: number;
}

export class UpdateCategoryDto {
  @ApiPropertyOptional({ example: 'Appetizers' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 'Start your meal with these' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsInt()
  @Min(0)
  @IsOptional()
  sortOrder?: number;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isActive?: boolean;
}

export class CreateMenuItemDto {
  @ApiProperty({ example: 'Margherita Pizza' })
  @IsString()
  name: string;

  @ApiPropertyOptional({ example: 'Classic tomato, mozzarella, and basil' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 12.99, description: 'Price in dollars' })
  @IsNumber()
  @IsPositive()
  price: number;

  @ApiProperty({ example: 'uuid-category', description: 'Category ID' })
  @IsUUID()
  categoryId: string;

  @ApiPropertyOptional({ example: 'https://example.com/image.jpg' })
  @IsString()
  @IsOptional()
  imageUrl?: string;

  @ApiPropertyOptional({ example: 'Gluten, Dairy', description: 'Comma-separated allergens' })
  @IsString()
  @IsOptional()
  allergens?: string;

  @ApiPropertyOptional({ example: 15, description: 'Estimated prep time in minutes' })
  @IsInt()
  @Min(0)
  @IsOptional()
  prepTimeMinutes?: number;

  @ApiPropertyOptional({ example: true, description: 'Featured item on menu' })
  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean;
}

export class UpdateMenuItemDto {
  @ApiPropertyOptional({ example: 'Margherita Pizza' })
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ example: 'Classic tomato, mozzarella, and basil' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ example: 14.99 })
  @IsNumber()
  @IsPositive()
  @IsOptional()
  price?: number;

  @ApiPropertyOptional({ example: 'uuid-category' })
  @IsUUID()
  @IsOptional()
  categoryId?: string;

  @ApiPropertyOptional({ example: 'https://example.com/image.jpg' })
  @IsString()
  @IsOptional()
  imageUrl?: string;

  @ApiPropertyOptional({ example: 'Gluten, Dairy' })
  @IsString()
  @IsOptional()
  allergens?: string;

  @ApiPropertyOptional({ example: 15 })
  @IsInt()
  @Min(0)
  @IsOptional()
  prepTimeMinutes?: number;

  @ApiPropertyOptional({ example: true, description: 'Whether item is available' })
  @IsBoolean()
  @IsOptional()
  isAvailable?: boolean;

  @ApiPropertyOptional({ example: true })
  @IsBoolean()
  @IsOptional()
  isFeatured?: boolean;
}
