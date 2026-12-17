import { Component, inject, signal, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ReviewService } from '../../services/review.service';
import { Review } from '../../models/review.model';
import { ConfirmationDialogComponent } from '../../components/confirmation-dialog/confirmation-dialog.component';

@Component({
  selector: 'app-admin-reviews',
  imports: [ConfirmationDialogComponent],
  templateUrl: './admin-reviews.component.html',
  styleUrl: './admin-reviews.component.css'
})
export class AdminReviewsComponent implements OnInit {
  private readonly reviewService = inject(ReviewService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  reviews = signal<Review[]>([]);
  page = signal(1);
  limit = signal(10);
  totalPages = signal(0);
  total = signal(0);

  toggling = signal<Set<string>>(new Set());
  deleting = signal<Set<string>>(new Set());
  pendingDeleteId = signal<string | null>(null);

  ngOnInit(): void {
    this.loadReviews();
  }

  loadReviews(): void {
    this.loading.set(true);
    this.error.set(null);
    this.reviewService.getAllReviews({ page: this.page(), limit: this.limit() }).subscribe({
      next: (res) => {
        this.reviews.set(res.data ?? []);
        this.total.set(res.pagination?.total ?? 0);
        this.totalPages.set(res.pagination?.totalPages ?? 0);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to load reviews.');
        this.loading.set(false);
      },
    });
  }

  toggleVisibility(review: Review): void {
    if (this.toggling().has(review._id)) {
      return;
    }
    this.toggling.set(new Set(this.toggling()).add(review._id));
    this.error.set(null);

    this.reviewService.toggleReviewVisibility(review._id).subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.reviews.update((list) =>
            list.map((r) => (r._id === review._id ? updated : r)),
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

  deleteReview(reviewId: string): void {
    if (!this.deleting().has(reviewId)) this.pendingDeleteId.set(reviewId);
  }

  confirmDelete(): void {
    const reviewId = this.pendingDeleteId();
    if (!reviewId || this.deleting().has(reviewId)) return;
    this.pendingDeleteId.set(null);
    this.deleting.set(new Set(this.deleting()).add(reviewId));
    this.error.set(null);

    this.reviewService.deleteReviewAdmin(reviewId).subscribe({
      next: () => {
        this.reviews.update((list) => list.filter((r) => r._id !== reviewId));
        this.total.update((total) => Math.max(0, total - 1));
        this.deleting.set(new Set());
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to delete review.');
        this.deleting.set(new Set());
      },
    });
  }

  cancelDelete(): void { this.pendingDeleteId.set(null); }

  goToPage(newPage: number): void {
    if (newPage < 1 || newPage > this.totalPages()) {
      return;
    }
    this.page.set(newPage);
    this.loadReviews();
  }

  goBack(): void {
    this.router.navigate(['/']);
  }

  customerName(review: Review): string {
    const userId = review.userId as unknown as { name?: string } | string;
    if (typeof userId === 'object' && userId?.name) {
      return userId.name;
    }
    return 'Customer';
  }

  isToggling(reviewId: string): boolean {
    return this.toggling().has(reviewId);
  }

  isDeleting(reviewId: string): boolean {
    return this.deleting().has(reviewId);
  }

  visibilityLabel(review: Review): string {
    return review.isVisible ? 'Visible' : 'Hidden';
  }
}
