import { Component, DestroyRef, effect, inject, signal, OnInit } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ProductService } from '../../services/product.service';
import { AuthService } from '../../services/auth.service';
import { Product, Season } from '../../models/product.model';
import { PendingOrder } from '../../models/order.model';
import { MainCategory } from '../../models/category.model';
import { MainCategoryService } from '../../services/main-category.service';
import { OrderService } from '../../services/order.service';
import { ProductCardComponent } from '../../components/product-card/product-card.component';
import { OrderDetailsDialogComponent } from '../../components/order-details-dialog/order-details-dialog.component';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';

@Component({
  selector: 'app-home',
  imports: [DatePipe, DecimalPipe, ProductCardComponent, OrderDetailsDialogComponent, RouterLink, MediaUrlPipe],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css'
})
export class HomeComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(MainCategoryService);
  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly auth = inject(AuthService);

  loading = signal(false);
  error = signal<string | null>(null);
  products = signal<Product[]>([]);
  newArrivals = signal<Product[]>([]);
  bestSellers = signal<Product[]>([]);
  categories = signal<MainCategory[]>([]);
  categoryError = signal<string | null>(null);
  currentUser = this.auth.currentUser;
  pendingOrders = signal<PendingOrder[]>([]);
  pendingOrdersLoading = signal(false);
  pendingOrdersError = signal<string | null>(null);
  selectedOrderId = signal<string | null>(null);
  hasActiveFilters = signal(false);
  private requestId = 0;
  private pendingOrdersRequestId = 0;

  constructor() {
    effect(() => {
      if (this.auth.role() === 'admin') {
        this.loadPendingOrders();
        return;
      }

      this.pendingOrdersRequestId++;
      this.pendingOrders.set([]);
      this.pendingOrdersLoading.set(false);
      this.pendingOrdersError.set(null);
      this.selectedOrderId.set(null);
    });
  }

  ngOnInit(): void {
    this.loadCategories();
    this.route.queryParamMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const search = params.get('search') ?? '';
      const mainCategory = params.get('mainCategory') ?? '';
      const season = params.get('season') ?? '';
      this.hasActiveFilters.set(!!(search || mainCategory || season));
      this.loadProducts(search, mainCategory, season);
    });
  }

  loadProducts(search = '', mainCategory = '', season = ''): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    this.productService.getProducts({
      page: 1,
      limit: 20,
      search: search || undefined,
      mainCategory: mainCategory || undefined,
      season: (season as Season) || undefined,
    }).subscribe({
      next: (res) => {
        if (requestId !== this.requestId) return;
        const products = res.data ?? [];
        this.products.set(products);
        this.newArrivals.set(products.filter((p) => p.isNew));
        this.bestSellers.set(products.filter((p) => p.isBestSeller));
        this.loading.set(false);
      },
      error: (err) => {
        if (requestId !== this.requestId) return;
        this.products.set([]);
        this.newArrivals.set([]);
        this.bestSellers.set([]);
        this.error.set(err.error?.message || 'Failed to load products.');
        this.loading.set(false);
      },
    });
  }

  loadCategories(): void {
    this.categoryError.set(null);
    this.categoryService.getAll(1, 100).subscribe({
      next: (res) => this.categories.set((res.data ?? []).filter((category) => !category.isDeleted && category.isVisible !== false)),
      error: (err) => {
        this.categories.set([]);
        this.categoryError.set(err.error?.message || 'Collections could not be loaded.');
      },
    });
  }

  loadPendingOrders(): void {
    if (this.auth.role() !== 'admin') return;

    const requestId = ++this.pendingOrdersRequestId;
    this.pendingOrdersLoading.set(true);
    this.pendingOrdersError.set(null);
    this.orderService.getPendingOrders().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        if (requestId !== this.pendingOrdersRequestId) return;
        this.pendingOrders.set(res.data ?? []);
        this.pendingOrdersLoading.set(false);
      },
      error: (err) => {
        if (requestId !== this.pendingOrdersRequestId) return;
        this.pendingOrdersError.set(err.error?.message || 'Failed to load pending orders.');
        this.pendingOrdersLoading.set(false);
      },
    });
  }

  viewOrder(orderId: string): void {
    this.selectedOrderId.set(orderId);
  }

  onOrderChanged(): void {
    this.loadPendingOrders();
  }

  customerName(order: PendingOrder): string {
    const user = order.userId;
    return user && typeof user === 'object' ? user.name || user.email || 'Customer' : 'Customer';
  }

  productName(item: PendingOrder['products'][number]): string {
    const product = item.product;
    return product && typeof product === 'object' ? product.name || 'Product unavailable' : 'Product unavailable';
  }

  itemCount(order: PendingOrder): number {
    return order.products.reduce((count, item) => count + item.quantity, 0);
  }

  hasProducts(): boolean {
    return this.products().length > 0;
  }

  goToLogin(): void {
    this.router.navigate(['/login']);
  }

  goToRegister(): void {
    this.router.navigate(['/register']);
  }
}
