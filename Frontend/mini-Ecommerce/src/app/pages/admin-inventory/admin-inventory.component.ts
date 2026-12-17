import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';
import { CurrencyPipe } from '@angular/common';

@Component({
  selector: 'app-admin-inventory',
  imports: [CurrencyPipe],
  templateUrl: './admin-inventory.component.html',
  styleUrl: './admin-inventory.component.css'
})
export class AdminInventoryComponent {
  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  products = signal<Product[]>([]);
  page = signal(1);
  total = signal(0);
  totalPages = signal(0);
  private requestId = 0;

  constructor() {
    this.loadProducts();
  }

  loadProducts(): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    this.productService.getAdminProducts({ page: this.page(), limit: 20 }).subscribe({
      next: (res) => {
        if (requestId !== this.requestId) return;
        this.products.set(res.data ?? []);
        this.total.set(res.pagination?.total ?? 0);
        this.totalPages.set(res.pagination?.totalPages ?? 0);
        this.loading.set(false);
      },
      error: (err) => {
        if (requestId !== this.requestId) return;
        this.products.set([]);
        this.error.set(err.error?.message || 'Failed to load inventory.');
        this.loading.set(false);
      },
    });
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.page.set(page);
    this.loadProducts();
  }

  goToEditProduct(productId: string): void {
    this.router.navigate(['/admin/products', productId, 'edit']);
  }

  stockStatus(stock: number): string {
    if (stock <= 0) return 'out';
    if (stock <= 3) return 'low';
    return 'ok';
  }

  goBack(): void {
    this.router.navigate(['/admin/dashboard']);
  }

  lowStockCount(): number {
    return this.products().filter((p) => p.stock <= 3).length;
  }

  outOfStockCount(): number {
    return this.products().filter((p) => p.stock <= 0).length;
  }
}
