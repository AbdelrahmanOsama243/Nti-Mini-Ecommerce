import { Component, inject, signal, OnInit } from '@angular/core';
import { OrderService } from '../../services/order.service';
import { Order, OrderStatus } from '../../models/order.model';
import { OrderDetailsDialogComponent } from '../../components/order-details-dialog/order-details-dialog.component';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-admin-orders',
  imports: [OrderDetailsDialogComponent, DatePipe],
  templateUrl: './admin-orders.component.html',
  styleUrl: './admin-orders.component.css'
})
export class AdminOrdersComponent implements OnInit {
  private readonly orderService = inject(OrderService);

  loading = signal(false);
  error = signal<string | null>(null);
  orders = signal<Order[]>([]);
  selectedOrderId = signal<string | null>(null);
  page = signal(1);
  total = signal(0);
  totalPages = signal(0);
  statusFilter = signal<OrderStatus | ''>('');
  readonly statuses: OrderStatus[] = ['pending', 'prepared', 'shipped', 'delivered', 'canceled', 'rejected', 'refunded'];
  private requestId = 0;

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    this.orderService.getAllOrders(this.statusFilter() || undefined, this.page(), 20).subscribe({
      next: (res) => {
        if (requestId !== this.requestId) return;
        this.orders.set(res.data ?? []);
        this.total.set(res.pagination?.total ?? 0);
        this.totalPages.set(res.pagination?.totalPages ?? 0);
        this.loading.set(false);
      },
      error: (err) => {
        if (requestId !== this.requestId) return;
        this.orders.set([]);
        this.error.set(err.error?.message || 'Failed to load orders.');
        this.loading.set(false);
      },
    });
  }

  viewOrder(orderId: string): void {
    this.selectedOrderId.set(orderId);
  }

  setStatus(value: string): void {
    this.statusFilter.set(value as OrderStatus | '');
    this.page.set(1);
    this.loadOrders();
  }
  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.page.set(page);
    this.loadOrders();
  }

  customerName(order: Order): string {
    const user: any = order.userId;
    return user && user.name ? user.name : 'Customer';
  }

  statusClass(status: string): string {
    return 'status-' + status;
  }
}
