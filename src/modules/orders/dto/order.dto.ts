import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { OrderStatus, PaymentMethod } from '../entities/order.entity';
import { OrderItemStatus } from '../entities/order-item.entity';

export class CreateOrderItemDto {
  @ApiProperty({ example: 'uuid-menu-item', description: 'Menu item ID' })
  @IsUUID()
  menuItemId: string;

  @ApiProperty({ example: 2, description: 'Quantity ordered' })
  @IsInt()
  @IsPositive()
  quantity: number;

  @ApiPropertyOptional({ example: 'No onions please' })
  @IsString()
  @IsOptional()
  specialInstructions?: string;
}

export class CreateOrderDto {
  @ApiProperty({ example: 'uuid-table', description: 'Table ID' })
  @IsUUID()
  tableId: string;

  @ApiProperty({ type: [CreateOrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];

  @ApiPropertyOptional({ example: 4, description: 'Number of guests' })
  @IsInt()
  @Min(1)
  @IsOptional()
  guestCount?: number;

  @ApiPropertyOptional({ example: 'Window seat order' })
  @IsString()
  @IsOptional()
  notes?: string;

  @ApiPropertyOptional({ example: 0, description: 'Discount amount in cents' })
  @IsInt()
  @Min(0)
  @IsOptional()
  discountAmount?: number;

  @ApiPropertyOptional({ example: 10, description: 'Tax rate percentage' })
  @IsInt()
  @Min(0)
  @IsOptional()
  taxRate?: number;
}

export class AddOrderItemsDto {
  @ApiProperty({ type: [CreateOrderItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];
}

export class UpdateOrderStatusDto {
  @ApiProperty({ enum: OrderStatus, example: OrderStatus.CONFIRMED })
  @IsEnum(OrderStatus)
  status: OrderStatus;
}

export class UpdateOrderItemStatusDto {
  @ApiProperty({ enum: OrderItemStatus, example: OrderItemStatus.PREPARING })
  @IsEnum(OrderItemStatus)
  status: OrderItemStatus;
}

export class ProcessPaymentDto {
  @ApiProperty({ enum: PaymentMethod, example: PaymentMethod.CARD })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;
}
