import { Component, ElementRef, EventEmitter, inject, Input, OnChanges, OnDestroy, Output, signal, SimpleChanges, ViewChild } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { Product } from '../../models/product.model';
import { ProductService } from '../../services/product.service';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';

@Component({
  selector: 'app-product-details-dialog',
  imports: [DatePipe, DecimalPipe, MediaUrlPipe],
  templateUrl: './product-details-dialog.component.html',
  styleUrl: './product-details-dialog.component.css',
})
export class ProductDetailsDialogComponent implements OnChanges, OnDestroy {
  @Input({ required: true }) productId = '';
  @Output() closed = new EventEmitter<void>();
  @ViewChild('dialog') dialogRef?: ElementRef<HTMLDialogElement>;

  private readonly productService = inject(ProductService);
  private readonly router = inject(Router);
  private requestId = 0;
  private opened = false;

  product = signal<Product | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);
  notFound = signal(false);
  selectedImage = signal('');

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['productId'] && this.productId) this.loadProduct();
  }
  ngAfterViewInit(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (dialog && !dialog.open) { dialog.showModal(); this.opened = true; }
  }
  ngOnDestroy(): void {
    if (this.dialogRef?.nativeElement.open) this.dialogRef.nativeElement.close();
  }
  loadProduct(): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    this.notFound.set(false);
    this.productService.getAdminProductById(this.productId).subscribe({
      next: (res) => {
        if (requestId !== this.requestId) return;
        const product = res.data ?? null;
        this.product.set(product);
        this.selectedImage.set(product?.images?.[0] ?? '');
        this.loading.set(false);
      },
      error: (err) => {
        if (requestId !== this.requestId) return;
        if (err.status === 404) this.notFound.set(true);
        else this.error.set(err.error?.message || 'Could not load product details.');
        this.loading.set(false);
      },
    });
  }
  selectImage(image: string): void { this.selectedImage.set(image); }
  imageError(event: Event): void {
    const image = event.target as HTMLImageElement;
    image.style.visibility = 'hidden';
    if (image.src === this.selectedImage()) this.selectedImage.set('');
  }
  stockStatus(stock: number): string {
    if (stock <= 0) return 'Out of stock';
    if (stock <= 3) return 'Low stock';
    return 'In stock';
  }
  categoryLabel(value: unknown): string {
    return value && typeof value === 'object' && 'name' in value
      ? String((value as { name: unknown }).name)
      : String(value ?? '');
  }
  edit(): void {
    const id = this.product()?._id ?? this.productId;
    this.close();
    this.router.navigate(['/admin/products', id, 'edit']);
  }
  close(): void {
    const dialog = this.dialogRef?.nativeElement;
    if (dialog?.open) dialog.close();
    else if (this.opened) { this.opened = false; this.closed.emit(); }
  }
  dialogClosed(): void {
    if (this.opened) { this.opened = false; this.closed.emit(); }
  }
  onCancel(event: Event): void { event.preventDefault(); this.close(); }
  backdropClick(event: MouseEvent): void {
    if (event.target === this.dialogRef?.nativeElement) this.close();
  }
}
