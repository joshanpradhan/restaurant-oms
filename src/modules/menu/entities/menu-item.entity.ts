import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { OrderItem } from '../../orders/entities/order-item.entity';
import { MenuCategory } from './menu-category.entity';

@Entity('menu_items')
export class MenuItem {
  @ApiProperty({ example: 'uuid-string' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Margherita Pizza' })
  @Column({ length: 150 })
  name: string;

  @ApiProperty({ example: 'Classic tomato, mozzarella, and basil', nullable: true })
  @Column({ type: 'text', nullable: true })
  description: string;

  @ApiProperty({ example: 12.99, description: 'Price in dollars' })
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @ApiProperty({ type: () => MenuCategory })
  @Index()
  @ManyToOne(() => MenuCategory, (category) => category.items, {
    onDelete: 'RESTRICT',
  })
  category: MenuCategory;

  @ApiProperty({ example: 'https://example.com/image.jpg', nullable: true })
  @Column({ nullable: true, length: 500 })
  imageUrl: string;

  @ApiProperty({ example: true, description: 'Whether item is available' })
  @Column({ default: true })
  isAvailable: boolean;

  @ApiProperty({ example: false, description: 'Featured on menu' })
  @Column({ default: false })
  isFeatured: boolean;

  @ApiProperty({ example: 'Gluten, Dairy', nullable: true, description: 'Comma-separated allergens' })
  @Column({ nullable: true, length: 255 })
  allergens: string;

  @ApiProperty({ example: 15, description: 'Prep time in minutes' })
  @Column({ default: 0 })
  prepTimeMinutes: number;

  @ApiHideProperty()
  @OneToMany(() => OrderItem, (orderItem) => orderItem.menuItem)
  orderItems: OrderItem[];

  @ApiProperty()
  @CreateDateColumn()
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updatedAt: Date;
}
