import { ApiHideProperty, ApiProperty } from '@nestjs/swagger';
import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Order } from '../../orders/entities/order.entity';

export enum TableStatus {
  AVAILABLE = 'available',
  OCCUPIED = 'occupied',
  RESERVED = 'reserved',
  CLEANING = 'cleaning',
}

@Entity('tables')
export class RestaurantTable {
  @ApiProperty({ example: 'uuid-string' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 1, description: 'Table number' })
  @Column({ unique: true })
  number: number;

  @ApiProperty({ example: 4, description: 'Seating capacity' })
  @Column()
  capacity: number;

  @ApiProperty({ enum: TableStatus, example: TableStatus.AVAILABLE })
  @Column({ type: 'enum', enum: TableStatus, default: TableStatus.AVAILABLE })
  status: TableStatus;

  @ApiProperty({ example: 'Patio', nullable: true })
  @Column({ nullable: true, length: 100 })
  location: string;

  @ApiHideProperty()
  @OneToMany(() => Order, (order) => order.table)
  orders: Order[];

  @ApiProperty()
  @CreateDateColumn()
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updatedAt: Date;
}
