import { Component, inject, signal, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { OrderService } from '../../services/order.service';
import { Order, OrderStatus } from '../../models/order.model';
import { OrderDetailsDialogComponent } from '../../components/order-details-dialog/order-details-dialog.component';
import { DatePipe } from '@angular/common';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';

@Component({
  selector: 'app-my-orders',
  imports: [OrderDetailsDialogComponent, DatePipe, MediaUrlPipe],
  templateUrl: './my-orders.component.html',
  styleUrl: './my-orders.component.css'
})
export class MyOrdersComponent implements OnInit {
  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  orders = signal<Order[]>([]);
  selectedOrderId = signal<string | null>(null);
  page = signal(1);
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
    this.orderService.getMyOrders(this.statusFilter() || undefined, this.page(), 20).subscribe({
      next: (res) => {
        if (requestId !== this.requestId) return;
        this.orders.set(res.data ?? []);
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

  goToCart(): void {
    this.router.navigate(['/cart']);
  }

  statusClass(status: string): string {
    return 'status-' + status;
  }

  statusLabel(status: OrderStatus): string {
    return status.charAt(0).toUpperCase() + status.slice(1);
  }

  firstProductName(order: Order): string {
    const product = order.products[0]?.product;
    return product && typeof product === 'object' ? product.name || 'Product' : 'Product';
  }

  firstProductImage(order: Order): string {
    const product = order.products[0]?.product;
    return product && typeof product === 'object' ? product.images?.[0] ?? '' : '';
  }

  deliverySummary(order: Order): string {
    if (order.shippingAddressSnapshot) return order.shippingAddressSnapshot;
    const address = order.shippingAddress;
    return typeof address === 'object' ? address.address || 'Delivery details unavailable' : 'Delivery details unavailable';
  }
}
