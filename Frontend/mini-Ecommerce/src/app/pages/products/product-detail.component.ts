import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { CartService } from '../../services/cart.service';
import { AuthService } from '../../services/auth.service';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';

@Component({
  selector: 'app-product-detail',
  imports: [DecimalPipe, RouterLink, MediaUrlPipe],
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.css',
})
export class ProductDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly auth = inject(AuthService);
  private requestId = 0;

  product = signal<Product | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  notFound = signal(false);
  selectedImage = signal('');
  quantity = signal(1);
  adding = signal(false);
  added = signal(false);
  cartError = signal<string | null>(null);
  currentProductId = signal('');
  readonly authReady = this.auth.restoreComplete;
  readonly isCustomer = () => this.auth.role() !== 'admin';

  ngOnInit(): void {
    this.route.paramMap.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((params) => {
      const id = params.get('id');
      if (id) this.loadProduct(id);
      else this.notFound.set(true);
    });
  }

  loadProduct(id: string): void {
    this.currentProductId.set(id);
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    this.notFound.set(false);
    this.productService.getProductById(id).subscribe({
      next: (res) => {
        if (requestId !== this.requestId) return;
        const product = res.data ?? null;
        this.product.set(product);
        this.selectedImage.set(product?.images?.[0] ?? '');
        this.quantity.set(1);
        this.loading.set(false);
      },
      error: (err) => {
        if (requestId !== this.requestId) return;
        if (err.status === 404) this.notFound.set(true);
        else this.error.set(err.error?.message || 'We could not load this product.');
        this.loading.set(false);
      },
    });
  }

  changeQuantity(change: number): void {
    const stock = this.product()?.stock ?? 0;
    this.quantity.update((current) => Math.min(stock, Math.max(1, current + change)));
    this.added.set(false);
    this.cartError.set(null);
  }

  addToCart(): void {
    const product = this.product();
    if (!product || product.stock <= 0 || !this.authReady() || this.adding()) return;
    if (this.quantity() > product.stock) {
      this.cartError.set(`Only ${product.stock} units available.`);
      return;
    }
    this.adding.set(true);
    this.added.set(false);
    this.cartError.set(null);
    if (this.auth.isAuthenticated()) {
      this.cartService.addToCart(product._id, this.quantity()).subscribe({
        next: () => { this.added.set(true); this.adding.set(false); },
        error: (err) => { this.cartError.set(err.error?.message || 'Could not add this product to your bag.'); this.adding.set(false); },
      });
    } else {
      this.cartService.addGuestItem(product._id, this.quantity());
      this.added.set(true);
      this.adding.set(false);
    }
  }

  stockLabel(stock: number): string {
    if (stock <= 0) return 'Out of stock';
    if (stock <= 3) return 'Only a few left';
    return 'In stock';
  }
  imageError(event: Event): void { (event.target as HTMLImageElement).style.visibility = 'hidden'; }
  categoryLabel(value: unknown): string {
    return value && typeof value === 'object' && 'name' in value
      ? String((value as { name: unknown }).name)
      : String(value ?? '');
  }
}
