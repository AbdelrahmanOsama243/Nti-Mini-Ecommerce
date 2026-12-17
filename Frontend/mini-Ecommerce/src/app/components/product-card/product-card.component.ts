import { Component, Input, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Router } from '@angular/router';
import { Product } from '../../models/product.model';
import { AuthService } from '../../services/auth.service';
import { CartService } from '../../services/cart.service';
import { MediaUrlPipe } from '../../pipes/media-url.pipe';

@Component({
  selector: 'app-product-card',
  imports: [DecimalPipe, MediaUrlPipe],
  templateUrl: './product-card.component.html',
  styleUrl: './product-card.component.css',
})
export class ProductCardComponent {
  @Input({ required: true }) product!: Product;

  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly cartService = inject(CartService);
  adding = signal(false);
  feedback = signal<string | null>(null);
  readonly authReady = this.auth.restoreComplete;

  readonly isCustomer = () => this.auth.role() !== 'admin';

  openDetails(): void {
    this.router.navigate(['/products', this.product._id]);
  }

  addToCart(event: MouseEvent): void {
    if (!this.isCustomer()) return;
    event.stopPropagation();
    if (this.product.stock <= 0 || this.adding() || !this.auth.restoreComplete()) return;
    this.feedback.set(null);
    this.adding.set(true);

    if (this.auth.isAuthenticated()) {
      this.cartService.addToCart(this.product._id, 1).subscribe({
        next: () => { this.feedback.set('Added to bag'); this.adding.set(false); },
        error: (err) => { this.feedback.set(err.error?.message || 'Could not add to bag'); this.adding.set(false); },
      });
    } else {
      this.cartService.addGuestItem(this.product._id, 1);
      this.feedback.set('Added to bag');
      this.adding.set(false);
    }
  }
}
