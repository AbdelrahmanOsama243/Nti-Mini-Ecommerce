import { Component, inject, signal, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { ProductService } from '../../services/product.service';
import { Product } from '../../models/product.model';
import { ProductDetailsDialogComponent } from '../product-details-dialog/product-details-dialog.component';
import { ConfirmationDialogComponent } from '../confirmation-dialog/confirmation-dialog.component';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';

@Component({
  selector: 'app-admin-product-list',
  imports: [DecimalPipe, ProductDetailsDialogComponent, ConfirmationDialogComponent, MediaUrlPipe],
  templateUrl: './admin-product-list.component.html',
  styleUrl: './admin-product-list.component.css'
})
export class AdminProductListComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  products = signal<Product[]>([]);
  page = signal(1);
  limit = signal(20);
  totalPages = signal(0);
  total = signal(0);
  search = signal('');

  toggling = signal<Set<string>>(new Set());
  deleting = signal<Set<string>>(new Set());
  correctingStock = signal<Set<string>>(new Set());
  selectedProductId = signal<string | null>(null);
  pendingDeleteId = signal<string | null>(null);
  private requestId = 0;

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    this.productService.getAdminProducts({
      page: this.page(),
      limit: this.limit(),
      search: this.search() || undefined,
    }).subscribe({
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
        this.error.set(err.error?.message || 'Failed to load products.');
        this.loading.set(false);
      },
    });
  }

  onSearchChange(value: string): void {
    this.search.set(value);
    this.page.set(1);
    this.loadProducts();
  }

  goToPage(newPage: number): void {
    if (newPage < 1 || newPage > this.totalPages()) {
      return;
    }
    this.page.set(newPage);
    this.loadProducts();
  }

  goToAddProduct(): void {
    this.router.navigate(['/admin/products/add']);
  }

  goToEditProduct(productId: string): void {
    this.router.navigate(['/admin/products', productId, 'edit']);
  }

  openProduct(productId: string): void {
    this.selectedProductId.set(productId);
  }

  requestDelete(productId: string): void {
    this.pendingDeleteId.set(productId);
  }

  closeProductDialog(): void {
    this.selectedProductId.set(null);
  }

  cancelDelete(): void {
    this.pendingDeleteId.set(null);
  }

  confirmDelete(): void {
    const productId = this.pendingDeleteId();
    if (!productId) return;
    this.pendingDeleteId.set(null);
    this.deleting.set(new Set(this.deleting()).add(productId));
    this.error.set(null);
    this.productService.deleteProduct(productId).subscribe({
      next: () => {
        this.products.update((list) => list.filter((product) => product._id !== productId));
        this.total.update((total) => Math.max(0, total - 1));
        this.deleting.set(new Set());
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to delete product.');
        this.deleting.set(new Set());
      },
    });
  }

  toggleVisibility(product: Product): void {
    if (this.toggling().has(product._id)) {
      return;
    }
    this.toggling.set(new Set(this.toggling()).add(product._id));
    this.error.set(null);

    this.productService.toggleVisibility(product._id).subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.products.update((list) =>
            list.map((p) => (p._id === product._id ? updated : p)),
          );
        }
        this.toggling.set(new Set());
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to update visibility.');
        this.toggling.set(new Set());
      },
    });
  }

  correctNegativeStock(product: Product): void {
    if (product.stock >= 0 || this.correctingStock().has(product._id)) {
      return;
    }

    this.correctingStock.set(new Set(this.correctingStock()).add(product._id));
    this.error.set(null);
    this.productService.updateStock(product._id, { stock: 0 }).subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.products.update((list) =>
            list.map((item) => item._id === product._id ? updated : item),
          );
        }
        this.correctingStock.set(new Set());
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to correct negative stock.');
        this.correctingStock.set(new Set());
      },
    });
  }

  isToggling(productId: string): boolean {
    return this.toggling().has(productId);
  }

  isDeleting(productId: string): boolean {
    return this.deleting().has(productId);
  }

  categoryLabel(product: Product): string {
    return product.categories
      .map((c) => {
        const main = (c.mainCategory as any)?.name ?? c.mainCategory;
        const sub = (c.subCategory as any)?.name ?? c.subCategory;
        return `${main} / ${sub}`;
      })
      .join(', ');
  }

  seasonsLabel(product: Product): string {
    return product.seasons.join(', ');
  }
}
