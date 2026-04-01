import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { MenuItem } from './menu-item.entity';

@Entity('menu_categories')
export class MenuCategory {
  @ApiProperty({ example: 'uuid-string' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Appetizers' })
  @Column({ unique: true, length: 100 })
  name: string;

  @ApiProperty({ example: 'Start your meal with these', nullable: true })
  @Column({ nullable: true, type: 'text' })
  description: string;

  @ApiProperty({ example: 1, description: 'Display order (lower first)' })
  @Column({ default: 0 })
  sortOrder: number;

  @ApiProperty({ example: true })
  @Column({ default: true })
  isActive: boolean;

  @ApiHideProperty()
  @OneToMany(() => MenuItem, (item) => item.category)
  items: MenuItem[];

  @ApiProperty()
  @CreateDateColumn()
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updatedAt: Date;
}
