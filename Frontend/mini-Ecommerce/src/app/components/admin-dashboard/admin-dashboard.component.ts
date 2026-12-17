import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DashboardService } from '../../services/dashboard.service';
import { DashboardStats } from '../../models/dashboard.model';

@Component({
  selector: 'app-admin-dashboard',
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent {
  private readonly dashboardService = inject(DashboardService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  loading = signal(false);
  error = signal<string | null>(null);
  stats = signal<DashboardStats | null>(null);

  private statsRequestId = 0;

  constructor() {
    this.loadStats();
  }

  loadStats(): void {
    const requestId = ++this.statsRequestId;
    this.loading.set(true);
    this.error.set(null);
    this.dashboardService.getStats().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (res) => {
        if (requestId !== this.statsRequestId) return;
        this.stats.set(res.data ?? null);
        this.loading.set(false);
      },
      error: (err) => {
        if (requestId !== this.statsRequestId) return;
        this.error.set(err.error?.message || 'Failed to load dashboard statistics.');
        this.loading.set(false);
      },
    });
  }

  goToProducts(): void {
    this.router.navigate(['/admin/products']);
  }

  goToOrders(): void {
    this.router.navigate(['/admin/orders']);
  }

  goToReviews(): void {
    this.router.navigate(['/admin/reviews']);
  }

  goToInventory(): void {
    this.router.navigate(['/admin/inventory']);
  }

  statLabel(key: string): string {
    const labels: Record<string, string> = {
      total: 'Total',
      visible: 'Visible',
      hidden: 'Hidden',
      lowStock: 'Low Stock',
      pending: 'Pending',
      prepared: 'Prepared',
      shipped: 'Shipped',
      delivered: 'Delivered',
      canceled: 'Canceled',
      rejected: 'Rejected',
      refunded: 'Refunded',
    };
    return labels[key] ?? key;
  }
}
