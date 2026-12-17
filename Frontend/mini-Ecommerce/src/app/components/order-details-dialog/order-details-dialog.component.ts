import { Component, ElementRef, EventEmitter, inject, Input, OnChanges, OnDestroy, Output, signal, SimpleChanges, ViewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { Order, OrderStatus } from '../../models/order.model';
import { OrderService } from '../../services/order.service';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';

const transitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ['prepared', 'canceled'],
  prepared: ['shipped', 'canceled'],
  shipped: ['delivered', 'rejected'],
  delivered: ['refunded'],
  canceled: [],
  rejected: [],
  refunded: [],
};

@Component({
  selector: 'app-order-details-dialog',
  imports: [DecimalPipe, ConfirmationDialogComponent, MediaUrlPipe],
  templateUrl: './order-details-dialog.component.html',
  styleUrl: './order-details-dialog.component.css',
})
export class OrderDetailsDialogComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) orderId = '';
  @Input() isAdmin = false;
  @Output() closed = new EventEmitter<void>();
  @Output() changed = new EventEmitter<void>();
  @ViewChild('dialog') dialogRef?: ElementRef<HTMLDialogElement>;

  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);
  private requestId = 0;
  private opened = false;

  order = signal<Order | null>(null);
  loading = signal(true);
  saving = signal(false);
  error = signal<string | null>(null);
  notFound = signal(false);
  pendingAction = signal<'cancel' | 'refund' | 'status' | null>(null);
  pendingStatus = signal<OrderStatus | null>(null);

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['orderId'] && this.orderId) this.loadOrder();
  }

  ngAfterViewInit(): void {
    this.show();
  }

  ngOnDestroy(): void {
    if (this.dialogRef?.nativeElement.open) this.dialogRef.nativeElement.close();
  }

  private show(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (dialog && !dialog.open) {
      dialog.showModal();
      this.opened = true;
    }
  }

  loadOrder(): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    this.notFound.set(false);
    const request = this.isAdmin
      ? this.orderService.getOrderByIdAdmin(this.orderId)
      : this.orderService.getOrderById(this.orderId);
    request.subscribe({
      next: (res) => {
        if (requestId !== this.requestId) return;
        this.order.set(res.data ?? null);
        this.loading.set(false);
      },
      error: (err) => {
        if (requestId !== this.requestId) return;
        if (err.status === 404) this.notFound.set(true);
        else this.error.set(err.error?.message || 'Could not load this order.');
        this.loading.set(false);
      },
    });
  }

  statuses(): OrderStatus[] {
    const status = this.order()?.status;
    return status ? transitions[status] : [];
  }

  canCancel(): boolean {
    const status = this.order()?.status;
    return status === 'pending' || status === 'prepared';
  }

  updateStatus(nextValue: string): void {
    const order = this.order();
    const next = nextValue as OrderStatus;
    if (!this.isAdmin || !order || this.saving() || !this.statuses().includes(next)) return;
    this.pendingStatus.set(next);
    this.pendingAction.set('status');
  }

  confirmPendingAction(): void {
    const action = this.pendingAction();
    const order = this.order();
    if (!action || !order || this.saving()) return;
    this.pendingAction.set(null);
    if (action === 'status') {
      const next = this.pendingStatus();
      this.pendingStatus.set(null);
      if (!next || !this.isAdmin || !this.statuses().includes(next)) return;
      this.saving.set(true);
      this.orderService.updateOrderStatus(order._id, next).subscribe({
        next: () => { this.saving.set(false); this.loadOrder(); this.changed.emit(); },
        error: (err) => { this.error.set(err.error?.message || 'Could not update order status.'); this.saving.set(false); },
      });
      return;
    }
    if (action === 'cancel') {
      if (!this.canCancel()) return;
      this.saving.set(true);
      const request = this.isAdmin
        ? this.orderService.cancelOrderAdmin(order._id)
        : this.orderService.cancelOrder(order._id);
      request.subscribe({
        next: () => { this.saving.set(false); this.loadOrder(); this.changed.emit(); },
        error: (err) => { this.error.set(err.error?.message || 'Could not cancel this order.'); this.saving.set(false); },
      });
      return;
    }
    if (action === 'refund') {
      if (!this.isAdmin || order.status !== 'delivered') return;
      this.saving.set(true);
      this.orderService.refundOrder(order._id).subscribe({
        next: () => { this.saving.set(false); this.loadOrder(); this.changed.emit(); },
        error: (err) => { this.error.set(err.error?.message || 'Could not refund this order.'); this.saving.set(false); },
      });
    }
  }

  cancelPendingAction(): void {
    this.pendingAction.set(null);
    this.pendingStatus.set(null);
  }

  cancelOrder(): void {
    const order = this.order();
    if (!order || !this.canCancel() || this.saving()) return;
    this.pendingAction.set('cancel');
  }

  refundOrder(): void {
    const order = this.order();
    if (!this.isAdmin || order?.status !== 'delivered' || this.saving()) return;
    this.pendingAction.set('refund');
  }

  customerName(): string {
    const user = this.order()?.userId as unknown as { name?: string; email?: string } | string | null;
    return user && typeof user === 'object' ? user.name || user.email || 'Customer' : 'Customer';
  }
  customerEmail(): string {
    const user = this.order()?.userId as unknown as { email?: string } | string | null;
    return user && typeof user === 'object' ? user.email || '' : '';
  }
  productName(item: Order['products'][number]): string {
    const value = item.product as unknown as { name?: string } | string;
    return value && typeof value === 'object' ? value.name || 'Product' : 'Product';
  }
  productImage(item: Order['products'][number]): string {
    const value = item.product as unknown as { images?: string[] } | string;
    return value && typeof value === 'object' ? value.images?.[0] ?? '' : '';
  }
  shippingAddress(): string {
    const order = this.order();
    if (order?.shippingAddressSnapshot) return order.shippingAddressSnapshot;
    const value = order?.shippingAddress as unknown as { address?: string } | string | undefined;
    return value && typeof value === 'object' ? value.address ?? '' : value ?? '';
  }
  phoneNumber(): string {
    const order = this.order();
    if (order?.phoneNumberSnapshot) return order.phoneNumberSnapshot;
    const value = order?.phoneNumber as unknown as { number?: string } | string | undefined;
    return value && typeof value === 'object' ? value.number ?? '' : value ?? '';
  }
  statusClass(status: OrderStatus): string { return `status-${status}`; }
  date(value: string): string { return new Date(value).toLocaleString(); }

  close(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (dialog?.open) dialog.close();
    else if (this.opened) {
      this.opened = false;
      this.closed.emit();
    }
  }
  dialogClosed(): void {
    if (this.opened) {
      this.opened = false;
      this.closed.emit();
    }
  }
  onCancel(event: Event): void { event.preventDefault(); this.close(); }
  backdropClick(event: MouseEvent): void {
    if (event.target === this.dialogRef?.nativeElement) this.close();
  }
  openFullPage(): void {
    const order = this.order();
    if (!order) return;
    this.close();
    this.router.navigate(this.isAdmin ? ['/admin/orders', order._id] : ['/orders', order._id]);
  }
}
