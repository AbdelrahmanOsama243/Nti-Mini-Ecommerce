import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { OrderService } from '../../services/order.service';
import { Order, OrderStatus } from '../../models/order.model';
import { ConfirmationDialogComponent } from '../../components/confirmation-dialog/confirmation-dialog.component';

const VALID_TRANSITIONS: Record<string, string[]> = {
  pending: ['prepared', 'canceled'],
  prepared: ['shipped', 'canceled'],
  shipped: ['delivered', 'rejected'],
  delivered: ['refunded'],
  canceled: [],
  rejected: [],
  refunded: [],
};

@Component({
  selector: 'app-admin-order-details',
  imports: [DecimalPipe, ConfirmationDialogComponent],
  templateUrl: './admin-order-details.component.html',
  styleUrl: './admin-order-details.component.css'
})
export class AdminOrderDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly orderService = inject(OrderService);

  allowedStatuses = computed(() => {
    const order = this.order();
    if (!order) {
      return [];
    }
    return VALID_TRANSITIONS[order.status] ?? [];
  });

  customerName(): string {
    const order = this.order();
    const user = order?.userId as unknown as { name?: string; email?: string } | string | null;
    if (user && typeof user === 'object') {
      return user.name || user.email || 'Customer';
    }
    return 'Customer';
  }

  shippingAddressLabel(): string {
    const order = this.order();
    if (order?.shippingAddressSnapshot) return order.shippingAddressSnapshot;
    const addr = order?.shippingAddress as unknown as { address?: string } | string | null;
    if (addr && typeof addr === 'object') {
      return addr.address || 'Address';
    }
    return String(addr ?? 'Address');
  }

  phoneNumberLabel(): string {
    const order = this.order();
    if (order?.phoneNumberSnapshot) return order.phoneNumberSnapshot;
    const phone = order?.phoneNumber as unknown as { number?: string } | string | null;
    if (phone && typeof phone === 'object') {
      return phone.number || 'Phone';
    }
    return String(phone ?? 'Phone');
  }

  productName(item: { product: unknown; quantity: number; price: number }): string {
    const prod = item.product as unknown as { name?: string } | string | null;
    if (prod && typeof prod === 'object') {
      return prod.name || 'Product';
    }
    return String(prod ?? 'Product');
  }

  loading = signal(false);
  error = signal<string | null>(null);
  notFound = signal(false);
  saving = signal(false);
  canceling = signal(false);
  refunding = signal(false);
  pendingAction = signal<'cancel' | 'refund' | 'status' | null>(null);
  pendingStatus = signal<OrderStatus | null>(null);

  order = signal<Order | null>(null);

  ngOnInit(): void {
    const orderId = this.route.snapshot.paramMap.get('id');
    if (!orderId) {
      this.notFound.set(true);
      return;
    }
    this.loadOrder(orderId);
  }

  loadOrder(orderId: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.notFound.set(false);
    this.orderService.getOrderByIdAdmin(orderId).subscribe({
      next: (res) => {
        this.order.set(res.data ?? null);
        this.loading.set(false);
      },
      error: (err) => {
        if (err.status === 404) {
          this.notFound.set(true);
        } else {
          this.error.set(err.error?.message || 'Failed to load order.');
        }
        this.loading.set(false);
      },
    });
  }

  updateStatus(newStatus: string): void {
    const order = this.order();
    if (!order || newStatus === order.status || this.saving()) {
      return;
    }
    if (!this.allowedStatuses().includes(newStatus)) {
      return;
    }
    this.error.set(null);
    this.pendingStatus.set(newStatus as OrderStatus);
    this.pendingAction.set('status');
  }

  confirmPendingAction(): void {
    const action = this.pendingAction();
    const order = this.order();
    if (!action || !order || this.saving() || this.canceling() || this.refunding()) return;
    this.pendingAction.set(null);

    if (action === 'status') {
      const next = this.pendingStatus();
      this.pendingStatus.set(null);
      if (!next || !this.allowedStatuses().includes(next)) return;
      this.saving.set(true);
      this.error.set(null);
      this.orderService.updateOrderStatus(order._id, next).subscribe({
        next: () => {
          this.saving.set(false);
          this.loadOrder(order._id);
        },
        error: (err) => {
          this.error.set(err.error?.message || 'Failed to update order status.');
          this.saving.set(false);
        },
      });
      return;
    }

    if (action === 'cancel') {
      this.confirmCancelOrder();
      return;
    }

    if (action === 'refund') {
      this.confirmRefundOrder();
      return;
    }
  }

  cancelOrder(): void {
    const order = this.order();
    if (!order || this.canceling()) {
      return;
    }
    this.pendingAction.set('cancel');
  }

  confirmCancelOrder(): void {
    const order = this.order();
    if (!order || this.pendingAction() !== 'cancel' || this.canceling()) return;
    this.pendingAction.set(null);
    this.canceling.set(true);
    this.error.set(null);
    this.orderService.cancelOrderAdmin(order._id).subscribe({
      next: () => {
        this.canceling.set(false);
        this.loadOrder(order._id);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to cancel order.');
        this.canceling.set(false);
      },
    });
  }

  refundOrder(): void {
    const order = this.order();
    if (!order || order.status !== 'delivered' || this.refunding()) {
      return;
    }
    this.pendingAction.set('refund');
  }

  confirmRefundOrder(): void {
    const order = this.order();
    if (!order || this.pendingAction() !== 'refund' || order.status !== 'delivered' || this.refunding()) return;
    this.pendingAction.set(null);
    this.refunding.set(true);
    this.error.set(null);
    this.orderService.refundOrder(order._id).subscribe({
      next: () => {
        this.refunding.set(false);
        this.loadOrder(order._id);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to refund order.');
        this.refunding.set(false);
      },
    });
  }

  cancelPendingAction(): void {
    this.pendingAction.set(null);
    this.pendingStatus.set(null);
  }

  goToAdminOrders(): void {
    this.router.navigate(['/admin/orders']);
  }

  isRefundable(): boolean {
    const order = this.order();
    return !!order && order.status === 'delivered';
  }

  statusClass(status: string): string {
    return 'status-' + status;
  }
}
