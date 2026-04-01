import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MenuItem } from '../../menu/entities/menu-item.entity';
import { Order } from './order.entity';

export enum OrderItemStatus {
  PENDING = 'pending',
  PREPARING = 'preparing',
  READY = 'ready',
  SERVED = 'served',
  CANCELLED = 'cancelled',
}

@Entity('order_items')
export class OrderItem {
  @ApiProperty({ example: 'uuid-string' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiHideProperty()
  @Index()
  @ManyToOne(() => Order, (order) => order.items, { onDelete: 'CASCADE' })
  order: Order;

  @ApiProperty({ type: () => MenuItem })
  @ManyToOne(() => MenuItem, (item) => item.orderItems, {
    onDelete: 'RESTRICT',
  })
  menuItem: MenuItem;

  @ApiProperty({ example: 2, description: 'Quantity ordered' })
  @Column()
  quantity: number;

  @ApiProperty({ example: 12.99, description: 'Price per unit at time of order' })
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  unitPrice: number;

  @ApiProperty({ example: 25.98, description: 'quantity × unitPrice' })
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  subtotal: number;

  @ApiProperty({ enum: OrderItemStatus, example: OrderItemStatus.PENDING })
  @Column({
    type: 'enum',
    enum: OrderItemStatus,
    default: OrderItemStatus.PENDING,
  })
  status: OrderItemStatus;

  @ApiProperty({ example: 'No onions please', nullable: true })
  @Column({ type: 'text', nullable: true })
  specialInstructions: string;

  @ApiProperty()
  @CreateDateColumn()
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updatedAt: Date;
}
