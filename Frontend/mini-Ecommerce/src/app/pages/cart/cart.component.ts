import { Component, Injector, inject, signal, computed, OnInit } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { forkJoin, of } from 'rxjs';
import { catchError, filter, map, take } from 'rxjs/operators';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';
import { ProductService } from '../../services/product.service';
import {
  getGuestCart,
  updateGuestCartQuantity,
  removeFromGuestCart,
  clearGuestCart,
  getGuestCartItemCount,
  GuestCartItem,
} from '../../storage/guest-cart.storage';
import { CartItem } from '../../models/cart.model';
import { Product } from '../../models/product.model';
import { ConfirmationDialogComponent } from '../../components/confirmation-dialog/confirmation-dialog.component';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';

export interface CartViewItem {
  productId: string;
  name: string;
  image: string;
  price: number;
  previousPrice: number | null;
  isPriceChanged: boolean;
  quantity: number;
  stock: number;
  available: boolean;
  source: 'guest' | 'database';
}

type PopulatedProduct = {
  _id: string;
  name: string;
  images: string[];
  stock: number;
  isVisible: boolean;
  isDeleted: boolean;
};

@Component({
  selector: 'app-cart',
  imports: [DecimalPipe, ConfirmationDialogComponent, MediaUrlPipe],
  templateUrl: './cart.component.html',
  styleUrl: './cart.component.css'
})
export class CartComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly cartService = inject(CartService);
  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  isAuthenticated = this.auth.isAuthenticated;
  restoreComplete = this.auth.restoreComplete;

  loading = signal(false);
  error = signal<string | null>(null);
  merging = signal(false);
  mergeError = signal<string | null>(null);

  cart = this.cartService.cart;
  guestCart = signal<GuestCartItem[]>([]);
  items = signal<CartViewItem[]>([]);

  updating = signal<Set<string>>(new Set());
  pendingClear = signal(false);

  ngOnInit(): void {
    if (this.auth.role() === 'admin') {
      this.router.navigate(['/admin/dashboard']);
      return;
    }
    if (this.auth.restoreComplete()) {
      this.initialize();
      return;
    }
    toObservable(this.auth.restoreComplete, { injector: this.injector })
      .pipe(filter((complete) => complete), take(1))
      .subscribe(() => this.initialize());
  }

  private initialize(): void {
    if (this.auth.isAuthenticated()) {
      const guest = getGuestCart();
      if (guest.length > 0) {
        this.mergeGuestCart(guest);
      } else {
        this.loadDatabaseCart();
      }
    } else {
      this.loadGuestCart();
    }
  }

  private loadDatabaseCart(): void {
    this.loading.set(true);
    this.error.set(null);
    this.cartService.getCart().subscribe({
      next: (res) => {
        const cart = res.data;
        this.items.set(this.mapDatabaseItems(cart?.products ?? []));
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to load cart.');
        this.loading.set(false);
      },
    });
  }

  private loadGuestCart(): void {
    const cart = getGuestCart();
    this.guestCart.set(cart);
    this.cartService.refreshGuestItemCount();
    this.fetchGuestCartProducts(cart);
  }

  private fetchGuestCartProducts(cart: GuestCartItem[]): void {
    this.loading.set(true);
    this.error.set(null);

    if (cart.length === 0) {
      this.items.set([]);
      this.loading.set(false);
      return;
    }

    const requests = cart.map((item) =>
      this.productService.getProductById(item.productId).pipe(
        map((res) => ({ item, product: res.data })),
        catchError(() => of({ item, product: null as Product | null })),
      ),
    );

    forkJoin(requests).subscribe((results) => {
      const viewItems: CartViewItem[] = results.map(({ item, product }) => {
        if (!product) {
          return {
            productId: item.productId,
            name: 'Product unavailable',
            image: '',
            price: 0,
            previousPrice: null,
            isPriceChanged: false,
            quantity: item.quantity,
            stock: 0,
            available: false,
            source: 'guest',
          };
        }
        return {
          productId: item.productId,
          name: product.name,
          image: product.images?.[0] ?? '',
          price: product.price,
          previousPrice: null,
          isPriceChanged: false,
          quantity: item.quantity,
          stock: product.stock,
          available: product.isVisible && !product.isDeleted && product.stock > 0,
          source: 'guest',
        };
      });
      this.items.set(viewItems);
      this.loading.set(false);
    });
  }

  private mapDatabaseItems(products: CartItem[]): CartViewItem[] {
    return products.map((item) => {
      const product = item.product as unknown as PopulatedProduct | string;
      const isString = typeof product === 'string';
      return {
        productId: isString ? product : product._id,
        name: isString ? 'Product' : product.name,
        image: isString ? '' : (product.images?.[0] ?? ''),
        price: item.price,
        previousPrice: item.previousPrice,
        isPriceChanged: item.isPriceChanged,
        quantity: item.quantity,
        stock: isString ? 0 : product.stock,
        available: isString
          ? false
          : product.isVisible && !product.isDeleted && product.stock > 0,
        source: 'database',
      };
    });
  }

  mergeGuestCart(items: GuestCartItem[]): void {
    if (this.merging()) {
      return;
    }
    this.merging.set(true);
    this.mergeError.set(null);
    this.cartService.mergeGuestCart(items).subscribe({
      next: (res) => {
        const cart = res.data;
        this.items.set(this.mapDatabaseItems(cart?.products ?? []));
        clearGuestCart();
        this.guestCart.set([]);
        this.cartService.refreshGuestItemCount();
        this.merging.set(false);
      },
      error: (err) => {
        this.mergeError.set(err.error?.message || 'Guest cart merge failed. Your guest cart is kept.');
        this.merging.set(false);
        this.loadDatabaseCart();
      },
    });
  }

  isUpdating(productId: string): boolean {
    return this.updating().has(productId);
  }

  changeQuantity(item: CartViewItem, delta: number): void {
    if (this.updating().has(item.productId)) {
      return;
    }
    const newQty = item.quantity + delta;
    if (newQty < 1) {
      return;
    }
    if (item.source === 'database' && newQty > item.stock) {
      this.error.set(`Only ${item.stock} units available.`);
      return;
    }
    this.updateQuantity(item.productId, newQty);
  }

  setQuantity(item: CartViewItem, quantity: number): void {
    if (this.updating().has(item.productId)) {
      return;
    }
    if (!isFinite(quantity) || quantity < 1) {
      return;
    }
    if (item.source === 'database' && quantity > item.stock) {
      this.error.set(`Only ${item.stock} units available.`);
      return;
    }
    this.updateQuantity(item.productId, quantity);
  }

  private updateQuantity(productId: string, quantity: number): void {
    this.updating.set(new Set(this.updating()).add(productId));
    this.error.set(null);

    const authenticated = this.auth.isAuthenticated();
    if (authenticated) {
      this.cartService.updateQuantity(productId, quantity).subscribe({
        next: () => {
          this.loadDatabaseCart();
          this.updating.set(new Set());
        },
        error: (err) => {
          this.error.set(err.error?.message || 'Failed to update quantity.');
          this.updating.set(new Set());
        },
      });
    } else {
      const cart = getGuestCart();
      updateGuestCartQuantity(cart, productId, quantity);
      this.loadGuestCart();
      this.updating.set(new Set());
    }
  }

  removeItem(item: CartViewItem): void {
    if (this.updating().has(item.productId)) {
      return;
    }
    this.updating.set(new Set(this.updating()).add(item.productId));
    this.error.set(null);

    const authenticated = this.auth.isAuthenticated();
    if (authenticated) {
      this.cartService.removeFromCart(item.productId).subscribe({
        next: () => {
          this.loadDatabaseCart();
          this.updating.set(new Set());
        },
        error: (err) => {
          this.error.set(err.error?.message || 'Failed to remove product.');
          this.updating.set(new Set());
        },
      });
    } else {
      const cart = getGuestCart();
      removeFromGuestCart(cart, item.productId);
      this.loadGuestCart();
      this.updating.set(new Set());
    }
  }

  clearCart(): void {
    if (this.loading() || this.updating().size > 0) {
      return;
    }
    this.pendingClear.set(true);
  }

  confirmClearCart(): void {
    if (!this.pendingClear() || this.loading() || this.updating().size > 0) return;
    this.pendingClear.set(false);
    this.loading.set(true);
    this.error.set(null);

    const authenticated = this.auth.isAuthenticated();
    if (authenticated) {
      this.cartService.clearCart().subscribe({
        next: () => {
          this.items.set([]);
          this.loading.set(false);
        },
        error: (err) => {
          this.error.set(err.error?.message || 'Failed to clear cart.');
          this.loading.set(false);
        },
      });
    } else {
      clearGuestCart();
      this.guestCart.set([]);
      this.cartService.refreshGuestItemCount();
      this.items.set([]);
      this.loading.set(false);
    }

  }

  cancelClearCart(): void { this.pendingClear.set(false); }

  goToCheckout(): void {
    if (!this.auth.isAuthenticated()) {
      return;
    }
    if (this.items().length === 0) {
      this.error.set('Your cart is empty.');
      return;
    }
    this.router.navigate(['/checkout']);
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  goToRegister(): void {
    this.router.navigate(['/register']);
  }

  continueShopping(): void {
    this.router.navigate(['/']);
  }

  protected readonly itemCount = computed(() => {
    if (this.auth.isAuthenticated()) {
      return this.cart()?.products.reduce((sum, i) => sum + i.quantity, 0) ?? 0;
    }
    return getGuestCartItemCount(this.guestCart());
  });
}
