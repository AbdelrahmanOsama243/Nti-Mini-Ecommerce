import { Component, inject, signal, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';
import { OrderService } from '../../services/order.service';
import { AddressService } from '../../services/address.service';
import { PhoneNumberService } from '../../services/phone-number.service';
import { Cart } from '../../models/cart.model';
import { Address } from '../../models/address.model';
import { PhoneNumber } from '../../models/phone-number.model';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-checkout',
  imports: [DecimalPipe, FormsModule],
  templateUrl: './checkout.component.html',
  styleUrl: './checkout.component.css'
})
export class CheckoutComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly cartService = inject(CartService);
  private readonly orderService = inject(OrderService);
  private readonly addressService = inject(AddressService);
  private readonly phoneNumberService = inject(PhoneNumberService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  success = signal(false);
  orderId = signal<string | null>(null);
  priceReviewRequired = signal(false);
  private checkoutAttemptKey = signal<string | null>(null);
  private checkoutAttemptStorageKey: string | null = null;

  addresses = signal<Address[]>([]);
  phoneNumbers = signal<PhoneNumber[]>([]);
  cart = signal<Cart | null>(null);

  selectedAddressId = signal<string>('');
  selectedPhoneNumberId = signal<string>('');

  ngOnInit(): void {
    if (this.auth.role() === 'admin') {
      this.router.navigate(['/admin/dashboard']);
      return;
    }
    const userId = this.auth.currentUser()?._id;
    this.checkoutAttemptStorageKey = `checkout-attempt-${userId ?? 'customer'}`;
    this.loading.set(true);
    this.error.set(null);

    this.addressService.getAddresses().subscribe({
      next: (res) => {
        this.addresses.set(res.data ?? []);
      },
      error: () => {
        this.addresses.set([]);
      },
    });

    this.phoneNumberService.getPhoneNumbers().subscribe({
      next: (res) => {
        this.phoneNumbers.set(res.data ?? []);
      },
      error: () => {
        this.phoneNumbers.set([]);
      },
    });

    this.cartService.getCart().subscribe({
      next: (res) => {
        this.cart.set(res.data ?? null);
        this.cartService.updateCartState(res.data ?? null);
        const savedAttempt = this.readSavedAttempt();
        const savedAttemptMatchesCart = !!(
          savedAttempt
          && res.data
          && savedAttempt.cartId === res.data._id
          && savedAttempt.revision === (res.data.revision ?? 0)
        );
        this.checkoutAttemptKey.set(
          savedAttemptMatchesCart ? savedAttempt?.key ?? null : null
        );
        if (savedAttempt && !savedAttemptMatchesCart) this.clearSavedAttemptKey();
        this.loading.set(false);
      },
      error: (err) => {
        // A customer may not have a cart yet; treat as empty instead of failing.
        if (err.status === 404) {
          this.cart.set(null);
          this.loading.set(false);
          return;
        }
        this.error.set(err.error?.message || 'Failed to load cart.');
        this.loading.set(false);
      },
    });
  }

  onAddressChange(value: string): void {
    this.selectedAddressId.set(value);
  }

  onPhoneChange(value: string): void {
    this.selectedPhoneNumberId.set(value);
  }

  priceDifference(item: Cart['products'][number]): number {
    return item.previousPrice === null
      ? 0
      : Math.abs(item.price - item.previousPrice);
  }

  priceDifferenceSign(item: Cart['products'][number]): string {
    return item.previousPrice !== null && item.price > item.previousPrice ? '+' : '-';
  }

  placeOrder(): void {
    if (this.loading()) {
      return;
    }

    this.error.set(null);

    const cart = this.cart();
    if (!cart || cart.products.length === 0) {
      this.error.set('Your cart is empty.');
      return;
    }

    if (!this.selectedAddressId()) {
      this.error.set('Please select a shipping address.');
      return;
    }

    if (!this.selectedPhoneNumberId()) {
      this.error.set('Please select a phone number.');
      return;
    }

    const checkoutKey = this.checkoutAttemptKey() ?? crypto.randomUUID();
    this.checkoutAttemptKey.set(checkoutKey);
    const currentCart = this.cart();
    if (currentCart) this.saveAttemptKey(checkoutKey, currentCart);
    this.priceReviewRequired.set(false);
    this.loading.set(true);

    this.orderService.createOrder(
      this.selectedAddressId(),
      this.selectedPhoneNumberId(),
      checkoutKey,
    ).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (res) => {
        const order = res.data;
        if (!order) {
          this.error.set('The server did not return the created order. Retry to safely check this checkout attempt.');
          return;
        }
        this.cart.set(res.cart ?? null);
        this.cartService.updateCartState(res.cart ?? null);
        this.orderId.set(order._id);
        this.success.set(true);
        this.clearSavedAttemptKey();
        this.router.navigate(['/']);
      },
      error: (err) => {
        const updatedCart = err.error?.cart;
        if (updatedCart && Array.isArray(updatedCart.products)) {
          this.cart.set(updatedCart);
          this.cartService.updateCartState(updatedCart);
        }
        const requiresPriceReview =
          Array.isArray(err.error?.changedItems) && err.error.changedItems.length > 0;
        this.priceReviewRequired.set(requiresPriceReview);
        if (requiresPriceReview) {
          const nextAttemptKey = crypto.randomUUID();
          this.checkoutAttemptKey.set(nextAttemptKey);
          const cart = this.cart();
          if (cart) this.saveAttemptKey(nextAttemptKey, cart);
        }
        this.error.set(err.error?.message || 'Failed to place order. Please try again.');
      },
    });
  }

  goToOrderDetails(): void {
    if (this.orderId()) {
      this.router.navigate(['/orders', this.orderId()]);
    }
  }

  goToCart(): void {
    this.router.navigate(['/cart']);
  }

  private readSavedAttempt(): { key: string; cartId: string; revision: number } | null {
    if (!this.checkoutAttemptStorageKey) return null;
    try {
      const value = sessionStorage.getItem(this.checkoutAttemptStorageKey);
      if (!value) return null;
      const [key, cartId, revisionText] = value.split(':');
      const revision = Number(revisionText);
      if (!key || !cartId || !Number.isInteger(revision) || revision < 0) return null;
      return { key, cartId, revision };
    } catch (error) {
      console.warn('Could not restore the checkout retry key from session storage.', error);
      return null;
    }
  }

  private saveAttemptKey(key: string, cart: Cart): void {
    if (!this.checkoutAttemptStorageKey) return;
    try {
      sessionStorage.setItem(
        this.checkoutAttemptStorageKey,
        `${key}:${cart._id}:${cart.revision ?? 0}`
      );
    } catch (error) {
      console.warn('Could not persist the checkout retry key in session storage.', error);
    }
  }

  private clearSavedAttemptKey(): void {
    if (!this.checkoutAttemptStorageKey) return;
    try {
      sessionStorage.removeItem(this.checkoutAttemptStorageKey);
    } catch (error) {
      console.warn('Could not clear the completed checkout retry key.', error);
    }
  }

  readonly paymentMethod = 'Cash on Delivery (COD)';
}
