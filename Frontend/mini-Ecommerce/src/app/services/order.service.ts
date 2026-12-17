import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Order, PendingOrder } from '../models/order.model';
import { ApiResponse } from '../models/api-response.model';
import { map } from 'rxjs';
import { Cart } from '../models/cart.model';

type OrderEnvelope = ApiResponse<Order> & { order?: Order; cart?: Cart; cartCleared?: boolean };

export interface OrderProductInput {
  product: string;
  quantity: number;
}

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly apiUrl = `${environment.apiUrl}/orders`;
  private readonly http = inject(HttpClient);

  createOrder(shippingAddress: string, phoneNumber: string, idempotencyKey: string) {
    return this.http.post<OrderEnvelope>(`${this.apiUrl}/`, {
      shippingAddress,
      phoneNumber,
      paymentMethod: 'cod',
    }, {
      headers: { 'Idempotency-Key': idempotencyKey },
    }).pipe(map((res) => ({ ...res, data: res.order ?? res.data })));
  }

  getMyOrders(status?: string, page = 1, limit = 10) {
    let params = new HttpParams()
      .set('page', String(page))
      .set('limit', String(limit));
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<ApiResponse<Order[]>>(this.apiUrl, { params });
  }

  getOrderById(orderId: string) {
    return this.http.get<OrderEnvelope>(`${this.apiUrl}/${orderId}`).pipe(
      map((res) => ({ ...res, data: res.order ?? res.data })),
    );
  }

  updateOrderItems(orderId: string, products: OrderProductInput[]) {
    return this.http.patch<OrderEnvelope>(`${this.apiUrl}/${orderId}/items`, {
      products,
    }).pipe(map((res) => ({ ...res, data: res.order ?? res.data })));
  }

  cancelOrder(orderId: string) {
    return this.http.patch<OrderEnvelope>(`${this.apiUrl}/${orderId}/cancel`, {}).pipe(
      map((res) => ({ ...res, data: res.order ?? res.data })),
    );
  }

  // ---------- Admin order operations (Backend-supported) ----------

  getAllOrders(status?: string, page = 1, limit = 10) {
    let params = new HttpParams()
      .set('page', String(page))
      .set('limit', String(limit));
    if (status) {
      params = params.set('status', status);
    }
    return this.http.get<ApiResponse<Order[]>>(`${this.apiUrl}/admin/all-orders`, { params });
  }

  getPendingOrders() {
    return this.http.get<ApiResponse<PendingOrder[]>>(`${this.apiUrl}/admin/pending-orders`);
  }

  getOrderByIdAdmin(orderId: string) {
    return this.http.get<OrderEnvelope>(`${this.apiUrl}/admin/${orderId}`).pipe(
      map((res) => ({ ...res, data: res.order ?? res.data })),
    );
  }

  updateOrderStatus(orderId: string, status: string) {
    return this.http.patch<OrderEnvelope>(`${this.apiUrl}/admin/${orderId}/status`, {
      status,
    }).pipe(map((res) => ({ ...res, data: res.order ?? res.data })));
  }

  cancelOrderAdmin(orderId: string) {
    return this.http.patch<OrderEnvelope>(`${this.apiUrl}/admin/${orderId}/cancel`, {}).pipe(
      map((res) => ({ ...res, data: res.order ?? res.data })),
    );
  }

  refundOrder(orderId: string) {
    return this.http.patch<OrderEnvelope>(`${this.apiUrl}/admin/${orderId}/refund`, {}).pipe(
      map((res) => ({ ...res, data: res.order ?? res.data })),
    );
  }
}
