import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { DataSource, EntityManager, Repository } from "typeorm";
import {
  PaginationDto,
  PaginatedResult,
  paginate,
} from "../../common/dto/pagination.dto";
import { MenuItem } from "../menu/entities/menu-item.entity";
import { RestaurantTable, TableStatus } from "../tables/entities/table.entity";
import { User } from "../users/entities/user.entity";
import {
  AddOrderItemsDto,
  CreateOrderDto,
  ProcessPaymentDto,
  UpdateOrderItemStatusDto,
  UpdateOrderStatusDto,
} from "./dto/order.dto";
import { OrderItem, OrderItemStatus } from "./entities/order-item.entity";
import { Order, OrderStatus, PaymentStatus } from "./entities/order.entity";

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    @InjectRepository(RestaurantTable)
    private readonly tableRepository: Repository<RestaurantTable>,
    @InjectRepository(MenuItem)
    private readonly menuItemRepository: Repository<MenuItem>,
    private readonly dataSource: DataSource,
  ) {}

  // ── Queries ───────────────────────────────────────────────────────────────

  async findAll(
    pagination: PaginationDto,
    status?: OrderStatus,
  ): Promise<PaginatedResult<Order>> {
    const qb = this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.table", "table")
      .leftJoinAndSelect("order.waiter", "waiter")
      .leftJoinAndSelect("order.items", "items")
      .leftJoinAndSelect("items.menuItem", "menuItem")
      .orderBy("order.createdAt", "DESC")
      .skip(pagination.skip)
      .take(pagination.limit);

    if (status) {
      qb.where("order.status = :status", { status });
    }

    const [items, total] = await qb.getManyAndCount();
    return paginate(items, total, pagination);
  }

  async findOne(id: string): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: [
        "table",
        "waiter",
        "items",
        "items.menuItem",
        "items.menuItem.category",
      ],
    });
    if (!order) throw new NotFoundException("Order not found");
    return order;
  }

  async findByTable(tableId: string): Promise<Order[]> {
    return this.orderRepository.find({
      where: {
        table: { id: tableId },
        status: OrderStatus.PENDING,
      },
      relations: ["items", "items.menuItem"],
      order: { createdAt: "DESC" },
    });
  }

  async findKitchenQueue(): Promise<Order[]> {
    return this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.table", "table")
      .leftJoinAndSelect("order.items", "items")
      .leftJoinAndSelect("items.menuItem", "menuItem")
      .where("order.status IN (:...statuses)", {
        statuses: [OrderStatus.CONFIRMED, OrderStatus.PREPARING],
      })
      .andWhere("items.status NOT IN (:...itemStatuses)", {
        itemStatuses: [OrderItemStatus.SERVED, OrderItemStatus.CANCELLED],
      })
      .orderBy("order.createdAt", "ASC")
      .getMany();
  }

  // ── Commands ──────────────────────────────────────────────────────────────

  async create(dto: CreateOrderDto, waiter: User): Promise<Order> {
    return this.dataSource.transaction(async (manager: EntityManager) => {
      const table = await manager.findOne(RestaurantTable, {
        where: { id: dto.tableId },
      });
      if (!table) throw new NotFoundException("Table not found");
      if (table.status === TableStatus.OCCUPIED) {
        throw new BadRequestException("Table is already occupied");
      }

      const menuItemIds = dto.items.map((i) => i.menuItemId);
      const menuItems = await manager.findByIds(MenuItem, menuItemIds);

      if (menuItems.length !== menuItemIds.length) {
        throw new NotFoundException("One or more menu items not found");
      }

      const unavailable = menuItems.filter((m) => !m.isAvailable);
      if (unavailable.length > 0) {
        throw new BadRequestException(
          `Items not available: ${unavailable.map((m) => m.name).join(", ")}`,
        );
      }

      const menuItemMap = new Map(menuItems.map((m) => [m.id, m]));

      const orderItems = dto.items.map((itemDto) => {
        const menuItem = menuItemMap.get(itemDto.menuItemId)!;
        const unitPrice = Number(menuItem.price);
        const subtotal = unitPrice * itemDto.quantity;

        return manager.create(OrderItem, {
          menuItem,
          quantity: itemDto.quantity,
          unitPrice,
          subtotal,
          specialInstructions: itemDto.specialInstructions,
        });
      });

      const subtotal = orderItems.reduce((sum, i) => sum + i.subtotal, 0);
      const taxRate = dto.taxRate ?? 10;
      const discountAmount = dto.discountAmount ?? 0;
      const taxAmount = (subtotal - discountAmount) * (taxRate / 100);
      const totalAmount = subtotal - discountAmount + taxAmount;

      const order = manager.create(Order, {
        orderNumber: this.generateOrderNumber(),
        table,
        waiter,
        items: orderItems,
        guestCount: dto.guestCount ?? 1,
        notes: dto.notes,
        subtotal,
        taxRate,
        taxAmount,
        discountAmount,
        totalAmount,
      });

      const savedOrder = await manager.save(Order, order);

      // Mark table as occupied
      table.status = TableStatus.OCCUPIED;
      await manager.save(RestaurantTable, table);

      return savedOrder;
    });
  }

  async addItems(id: string, dto: AddOrderItemsDto): Promise<Order> {
    return this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id },
        relations: ["items"],
      });
      if (!order) throw new NotFoundException("Order not found");

      this.assertOrderEditable(order);

      const menuItemIds = dto.items.map((i) => i.menuItemId);
      const menuItems = await manager.findByIds(MenuItem, menuItemIds);

      if (menuItems.length !== menuItemIds.length) {
        throw new NotFoundException("One or more menu items not found");
      }

      const menuItemMap = new Map(menuItems.map((m) => [m.id, m]));

      const newItems = dto.items.map((itemDto) => {
        const menuItem = menuItemMap.get(itemDto.menuItemId)!;
        const unitPrice = Number(menuItem.price);
        return manager.create(OrderItem, {
          order,
          menuItem,
          quantity: itemDto.quantity,
          unitPrice,
          subtotal: unitPrice * itemDto.quantity,
          specialInstructions: itemDto.specialInstructions,
        });
      });

      await manager.save(OrderItem, newItems);

      return this.recalculateAndSave(manager, order.id);
    });
  }

  async updateStatus(id: string, dto: UpdateOrderStatusDto): Promise<Order> {
    const order = await this.findOne(id);
    this.validateStatusTransition(order.status, dto.status);
    order.status = dto.status;
    return this.orderRepository.save(order);
  }

  async updateItemStatus(
    orderId: string,
    itemId: string,
    dto: UpdateOrderItemStatusDto,
  ): Promise<OrderItem> {
    const item = await this.orderItemRepository.findOne({
      where: { id: itemId, order: { id: orderId } },
    });
    if (!item) throw new NotFoundException("Order item not found");

    item.status = dto.status;
    const savedItem = await this.orderItemRepository.save(item);

    // Auto-advance order status if all items are ready
    await this.syncOrderStatusFromItems(orderId);

    return savedItem;
  }

  async cancelItem(orderId: string, itemId: string): Promise<Order> {
    return this.dataSource.transaction(async (manager) => {
      const item = await manager.findOne(OrderItem, {
        where: { id: itemId, order: { id: orderId } },
      });
      if (!item) throw new NotFoundException("Order item not found");

      if (item.status === OrderItemStatus.SERVED) {
        throw new BadRequestException("Cannot cancel a served item");
      }

      item.status = OrderItemStatus.CANCELLED;
      await manager.save(OrderItem, item);

      return this.recalculateAndSave(manager, orderId);
    });
  }

  async processPayment(id: string, dto: ProcessPaymentDto): Promise<Order> {
    const order = await this.findOne(id);

    if (
      order.status !== OrderStatus.SERVED &&
      order.status !== OrderStatus.COMPLETED
    ) {
      throw new BadRequestException("Order must be served before payment");
    }

    if (order.paymentStatus === PaymentStatus.PAID) {
      throw new BadRequestException("Order is already paid");
    }

    return this.dataSource.transaction(async (manager) => {
      order.paymentMethod = dto.paymentMethod;
      order.paymentStatus = PaymentStatus.PAID;
      order.status = OrderStatus.COMPLETED;
      order.paidAt = new Date();

      const saved = await manager.save(Order, order);

      // Free the table
      await manager.update(RestaurantTable, order.table.id, {
        status: TableStatus.CLEANING,
      });

      return saved;
    });
  }

  async cancel(id: string): Promise<Order> {
    return this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, {
        where: { id },
        relations: ["table"],
      });
      if (!order) throw new NotFoundException("Order not found");

      if (order.status === OrderStatus.COMPLETED) {
        throw new BadRequestException("Cannot cancel a completed order");
      }
      if (order.status === OrderStatus.CANCELLED) {
        throw new BadRequestException("Order is already cancelled");
      }

      order.status = OrderStatus.CANCELLED;
      const saved = await manager.save(Order, order);

      // Free the table if this was the only active order
      await manager.update(RestaurantTable, order.table.id, {
        status: TableStatus.AVAILABLE,
      });

      return saved;
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private assertOrderEditable(order: Order): void {
    const nonEditableStatuses = [
      OrderStatus.COMPLETED,
      OrderStatus.CANCELLED,
      OrderStatus.SERVED,
    ];
    if (nonEditableStatuses.includes(order.status)) {
      throw new BadRequestException(
        `Cannot modify an order with status: ${order.status}`,
      );
    }
  }

  private validateStatusTransition(
    current: OrderStatus,
    next: OrderStatus,
  ): void {
    const transitions: Record<OrderStatus, OrderStatus[]> = {
      [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
      [OrderStatus.CONFIRMED]: [OrderStatus.PREPARING, OrderStatus.CANCELLED],
      [OrderStatus.PREPARING]: [OrderStatus.READY, OrderStatus.CANCELLED],
      [OrderStatus.READY]: [OrderStatus.SERVED],
      [OrderStatus.SERVED]: [OrderStatus.COMPLETED],
      [OrderStatus.COMPLETED]: [],
      [OrderStatus.CANCELLED]: [],
    };

    if (!transitions[current].includes(next)) {
      throw new BadRequestException(
        `Invalid status transition: ${current} → ${next}`,
      );
    }
  }

  private async syncOrderStatusFromItems(orderId: string): Promise<void> {
    const items = await this.orderItemRepository.find({
      where: { order: { id: orderId } },
    });

    const activeItems = items.filter(
      (i) => i.status !== OrderItemStatus.CANCELLED,
    );

    if (activeItems.every((i) => i.status === OrderItemStatus.READY)) {
      await this.orderRepository.update(orderId, { status: OrderStatus.READY });
    } else if (
      activeItems.some((i) => i.status === OrderItemStatus.PREPARING)
    ) {
      await this.orderRepository.update(orderId, {
        status: OrderStatus.PREPARING,
      });
    }
  }

  private async recalculateAndSave(
    manager: EntityManager,
    orderId: string,
  ): Promise<Order> {
    const order = await manager.findOne(Order, {
      where: { id: orderId },
      relations: ["items"],
    });
    if (!order) throw new NotFoundException("Order not found");

    const activeItems = order.items.filter(
      (i) => i.status !== OrderItemStatus.CANCELLED,
    );

    order.subtotal = activeItems.reduce(
      (sum, i) => sum + Number(i.subtotal),
      0,
    );
    order.taxAmount =
      (order.subtotal - Number(order.discountAmount)) *
      (Number(order.taxRate) / 100);
    order.totalAmount =
      order.subtotal - Number(order.discountAmount) + order.taxAmount;

    return manager.save(Order, order);
  }

  private generateOrderNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 5).toUpperCase();
    return `ORD-${timestamp}-${random}`;
  }
}
