import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/roles.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { User, UserRole } from '../users/entities/user.entity';
import { OrderStatus } from './entities/order.entity';
import {
  AddOrderItemsDto,
  CreateOrderDto,
  ProcessPaymentDto,
  UpdateOrderItemStatusDto,
  UpdateOrderStatusDto,
} from './dto/order.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'List all orders (paginated)' })
  @ApiQuery({ name: 'status', required: false, enum: OrderStatus, description: 'Filter by status' })
  @ApiResponse({ status: 200, description: 'List of orders' })
  findAll(
    @Query() pagination: PaginationDto,
    @Query('status') status?: OrderStatus,
  ) {
    return this.ordersService.findAll(pagination, status);
  }

  @Get('kitchen-queue')
  @Roles(UserRole.KITCHEN, UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get kitchen queue (active orders for kitchen)' })
  @ApiResponse({ status: 200, description: 'Kitchen queue' })
  @ApiResponse({ status: 403, description: 'Forbidden - kitchen/manager/admin only' })
  kitchenQueue() {
    return this.ordersService.findKitchenQueue();
  }

  @Get('table/:tableId')
  @ApiOperation({ summary: 'Get active orders for a table' })
  @ApiResponse({ status: 200, description: 'List of orders for table' })
  findByTable(@Param('tableId', ParseUUIDPipe) tableId: string) {
    return this.ordersService.findByTable(tableId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order by ID with full details' })
  @ApiResponse({ status: 200, description: 'Order details' })
  @ApiResponse({ status: 404, description: 'Order not found' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.ordersService.findOne(id);
  }

  @Post()
  @Roles(UserRole.WAITER, UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new order' })
  @ApiResponse({ status: 201, description: 'Order created' })
  @ApiResponse({ status: 400, description: 'Table occupied or items unavailable' })
  @ApiResponse({ status: 404, description: 'Table or menu items not found' })
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: User) {
    return this.ordersService.create(dto, user);
  }

  @Post(':id/items')
  @Roles(UserRole.WAITER, UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Add items to existing order' })
  @ApiResponse({ status: 200, description: 'Items added' })
  @ApiResponse({ status: 400, description: 'Order not editable' })
  @ApiResponse({ status: 404, description: 'Order or menu items not found' })
  addItems(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AddOrderItemsDto,
  ) {
    return this.ordersService.addItems(id, dto);
  }

  @Patch(':id/status')
  @Roles(UserRole.WAITER, UserRole.KITCHEN, UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update order status' })
  @ApiResponse({ status: 200, description: 'Status updated' })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(id, dto);
  }

  @Patch(':id/items/:itemId/status')
  @Roles(UserRole.KITCHEN, UserRole.WAITER, UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Update individual item status' })
  @ApiResponse({ status: 200, description: 'Item status updated' })
  @ApiResponse({ status: 404, description: 'Order item not found' })
  updateItemStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
    @Body() dto: UpdateOrderItemStatusDto,
  ) {
    return this.ordersService.updateItemStatus(id, itemId, dto);
  }

  @Patch(':id/items/:itemId/cancel')
  @Roles(UserRole.WAITER, UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Cancel a single order item' })
  @ApiResponse({ status: 200, description: 'Item cancelled' })
  @ApiResponse({ status: 400, description: 'Cannot cancel served item' })
  cancelItem(
    @Param('id', ParseUUIDPipe) id: string,
    @Param('itemId', ParseUUIDPipe) itemId: string,
  ) {
    return this.ordersService.cancelItem(id, itemId);
  }

  @Post(':id/payment')
  @Roles(UserRole.WAITER, UserRole.MANAGER, UserRole.ADMIN)
  @ApiOperation({ summary: 'Process payment for order' })
  @ApiResponse({ status: 200, description: 'Payment processed' })
  @ApiResponse({ status: 400, description: 'Order must be served before payment' })
  processPayment(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ProcessPaymentDto,
  ) {
    return this.ordersService.processPayment(id, dto);
  }

  @Patch(':id/cancel')
  @Roles(UserRole.MANAGER, UserRole.ADMIN)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel entire order' })
  @ApiResponse({ status: 200, description: 'Order cancelled' })
  @ApiResponse({ status: 400, description: 'Cannot cancel completed order' })
  cancel(@Param('id', ParseUUIDPipe) id: string) {
    return this.ordersService.cancel(id);
  }
}
