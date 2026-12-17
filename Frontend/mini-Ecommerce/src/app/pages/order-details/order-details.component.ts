import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { OrderService } from '../../services/order.service';
import { Order } from '../../models/order.model';
import { ConfirmationDialogComponent } from '../../components/confirmation-dialog/confirmation-dialog.component';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';

type OrderProductView = {
  productId: string;
  name: string;
  image: string;
  quantity: number;
  price: number;
  previousPrice: number | null;
  isPriceChanged: boolean;
  isChanged: boolean;
};

@Component({
  selector: 'app-order-details',
  imports: [DecimalPipe, ConfirmationDialogComponent, MediaUrlPipe],
  templateUrl: './order-details.component.html',
  styleUrl: './order-details.component.css'
})
export class OrderDetailsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly orderService = inject(OrderService);

  loading = signal(false);
  error = signal<string | null>(null);
  notFound = signal(false);
  canceling = signal(false);
  pendingCancel = signal(false);
  saving = signal(false);
  editMode = signal(false);

  order = signal<Order | null>(null);
  editedQuantities = signal<Record<string, number>>({});

  items = computed(() => {
    const order = this.order();
    if (!order) {
      return [];
    }
    return order.products.map((item) => {
      const product: any = item.product;
      return {
        productId: typeof product === 'string' ? product : product._id,
        name: typeof product === 'string' ? 'Product' : product.name,
        image: typeof product === 'string' ? '' : (product.images?.[0] ?? ''),
        quantity: item.quantity,
        price: item.price,
        previousPrice: item.previousPrice,
        isPriceChanged: item.isPriceChanged,
        isChanged: item.isChanged,
      } as OrderProductView;
    });
  });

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
    this.orderService.getOrderById(orderId).subscribe({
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

  canCancel(): boolean {
    const order = this.order();
    return !!order && (order.status === 'pending' || order.status === 'prepared');
  }

  canEditItems(): boolean {
    const order = this.order();
    return !!order && order.status === 'pending';
  }

  statusClass(status: string): string {
    return 'status-' + status;
  }

  setEditedQuantity(productId: string, quantity: number): void {
    this.editedQuantities.set({ ...this.editedQuantities(), [productId]: quantity });
  }

  cancelOrder(): void {
    const order = this.order();
    if (!order || !this.canCancel()) {
      return;
    }
    this.pendingCancel.set(true);
  }

  confirmCancelOrder(): void {
    const order = this.order();
    if (!order || !this.pendingCancel() || !this.canCancel() || this.canceling()) return;
    this.pendingCancel.set(false);
    this.canceling.set(true);
    this.error.set(null);
    this.orderService.cancelOrder(order._id).subscribe({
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

  updateItems(): void {
    const order = this.order();
    if (!order || !this.canEditItems()) {
      return;
    }
    if (this.saving()) {
      return;
    }
    this.error.set(null);

    const products = order.products.map((item) => {
      const product: any = item.product;
      const productId = typeof product === 'string' ? product : product._id;
      const quantity = this.editedQuantities()[productId] ?? item.quantity;
      return {
        product: productId,
        quantity,
      };
    });

    this.saving.set(true);
    this.orderService.updateOrderItems(order._id, products).subscribe({
      next: () => {
        this.saving.set(false);
        this.editMode.set(false);
        this.editedQuantities.set({});
        this.loadOrder(order._id);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to update order items.');
        this.saving.set(false);
      },
    });
  }

  goToMyOrders(): void {
    this.router.navigate(['/my-orders']);
  }

  shippingAddressLabel(): string {
    const order = this.order();
    if (!order) return '';
    if (order.shippingAddressSnapshot) return order.shippingAddressSnapshot;
    const address = order.shippingAddress;
    return typeof address === 'object' ? address.address ?? '' : '';
  }

  phoneNumberLabel(): string {
    const order = this.order();
    if (!order) return '';
    if (order.phoneNumberSnapshot) return order.phoneNumberSnapshot;
    const phoneNumber = order.phoneNumber;
    return typeof phoneNumber === 'object' ? phoneNumber.number ?? '' : '';
  }

  readonly cancellableStatuses = ['pending', 'prepared'];
}
