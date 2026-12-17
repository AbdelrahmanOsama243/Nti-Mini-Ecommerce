import { Component, computed, effect, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { MainCategoryService } from '../../services/main-category.service';
import { CartService } from '../../services/cart.service';
import { MainCategory } from '../../models/category.model';
import { filter } from 'rxjs';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css'
})
export class HeaderComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly categoryService = inject(MainCategoryService);
  private readonly cartService = inject(CartService);

  readonly currentUser = this.auth.currentUser;
  readonly isAuthenticated = this.auth.isAuthenticated;
  readonly restoreComplete = this.auth.restoreComplete;
  readonly role = this.auth.role;
  readonly categories = signal<MainCategory[]>([]);
  readonly mobileMenuOpen = signal(false);
  readonly isAdminArea = signal(this.router.url.startsWith('/admin'));
  readonly cartError = signal<string | null>(null);
  readonly cartCount = computed(() => {
    if (!this.isAuthenticated()) return this.cartService.guestItemCount();
    return this.cartService.cart()?.products.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  });

  constructor() {
    this.router.events.pipe(filter((event) => event instanceof NavigationEnd)).subscribe(() => {
      this.isAdminArea.set(this.router.url.startsWith('/admin'));
      this.mobileMenuOpen.set(false);
    });
    this.categoryService.getAll(1, 100).subscribe({
      next: (res) => this.categories.set((res.data ?? []).filter((category) => !category.isDeleted && category.isVisible !== false)),
      error: () => this.categories.set([]),
    });
    effect(() => {
      if (this.restoreComplete() && this.isAuthenticated()) {
        this.cartService.getCart().subscribe({
          error: () => this.cartError.set('Cart count is unavailable'),
        });
      }
    });
  }

  readonly userInitial = computed(() => {
    const user = this.currentUser();
    return user?.name ? user.name.charAt(0).toUpperCase() : '?';
  });

  readonly accountRoute = computed(() => {
    return this.currentUser() ? '/account/profile' : '/login';
  });

  onUserIconClick(): void {
    if (this.isAuthenticated()) {
      this.router.navigate([this.accountRoute()]);
    } else {
      this.router.navigate(['/login']);
    }
  }

  logout(): void {
    this.auth.logout();
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update((open) => !open);
  }

  search(value: string): void {
    this.router.navigate(['/products'], { queryParams: { search: value.trim() || null } });
  }
}
