import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, tap } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Cart } from '../models/cart.model';
import { ApiResponse } from '../models/api-response.model';
import {
  addToGuestCart,
  getGuestCart,
  getGuestCartItemCount,
  GuestCartItem,
} from '../storage/guest-cart.storage';

type CartEnvelope = ApiResponse<Cart> & { cart?: Cart };

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly apiUrl = `${environment.apiUrl}/cart`;
  private readonly http = inject(HttpClient);

  private readonly _cart = signal<Cart | null>(null);
  readonly cart = this._cart.asReadonly();
  readonly guestItemCount = signal(getGuestCartItemCount(getGuestCart()));

  addGuestItem(productId: string, quantity: number): void {
    const updated = addToGuestCart(getGuestCart(), productId, quantity);
    this.guestItemCount.set(getGuestCartItemCount(updated));
  }

  refreshGuestItemCount(): void {
    this.guestItemCount.set(getGuestCartItemCount(getGuestCart()));
  }

  updateCartState(cart: Cart | null): void {
    this._cart.set(cart);
  }

  private normalize(res: CartEnvelope): ApiResponse<Cart> {
    return { ...res, data: res.cart ?? res.data };
  }

  getCart() {
    return this.http.get<CartEnvelope>(this.apiUrl).pipe(
      map((res) => this.normalize(res)),
      tap((res) => this._cart.set(res.data ?? null)),
    );
  }

  addToCart(productId: string, quantity: number) {
    return this.http
      .post<CartEnvelope>(`${this.apiUrl}/items`, {
        product: productId,
        quantity,
      })
      .pipe(
        map((res) => this.normalize(res)),
        tap((res) => this._cart.set(res.data ?? null)),
      );
  }

  updateQuantity(productId: string, quantity: number) {
    return this.http
      .patch<CartEnvelope>(`${this.apiUrl}/items/${productId}`, {
        quantity,
      })
      .pipe(
        map((res) => this.normalize(res)),
        tap((res) => this._cart.set(res.data ?? null)),
      );
  }

  removeFromCart(productId: string) {
    return this.http.delete<CartEnvelope>(`${this.apiUrl}/items/${productId}`).pipe(
      map((res) => this.normalize(res)),
      tap((res) => this._cart.set(res.data ?? null)),
    );
  }

  clearCart() {
    return this.http.delete<CartEnvelope>(this.apiUrl).pipe(
      map((res) => this.normalize(res)),
      tap((res) => this._cart.set(res.data ?? null)),
    );
  }

  /**
   * Merges a guest cart into the authenticated user's database cart.
   * The backend creates the authenticated cart when missing, combines duplicate
   * quantities, and returns the merged cart in `data`. The guest cart is only
   * removed by the caller after this request succeeds.
   */
  mergeGuestCart(items: GuestCartItem[]) {
    return this.http.post<ApiResponse<Cart>>(`${this.apiUrl}/merge`, { items }).pipe(
      tap((res) => this._cart.set(res.data ?? null)),
    );
  }

  /** Clears the in-memory authenticated cart (e.g. on logout). */
  resetCart(): void {
    this._cart.set(null);
  }
}
