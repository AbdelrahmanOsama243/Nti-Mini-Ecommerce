import { Component, inject, signal, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Router } from '@angular/router';
import { ReviewService } from '../../services/review.service';
import { OrderService } from '../../services/order.service';
import { Review, CreateReview, UpdateReview } from '../../models/review.model';
import { ConfirmationDialogComponent } from '../../components/confirmation-dialog/confirmation-dialog.component';

@Component({
  selector: 'app-create-review',
  imports: [DatePipe, ConfirmationDialogComponent],
  templateUrl: './create-review.component.html',
  styleUrl: './create-review.component.css'
})
export class CreateReviewComponent implements OnInit {
  private readonly reviewService = inject(ReviewService);
  private readonly orderService = inject(OrderService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  success = signal(false);
  submitting = signal(false);

  review = signal<Review | null>(null);
  editing = signal(false);
  deleteLoading = signal(false);
  pendingDelete = signal(false);

  rating = signal<number | null>(null);
  comment = signal('');

  eligible = signal<boolean | null>(null);

  ngOnInit(): void {
    this.checkEligibility();
  }

  checkEligibility(): void {
    this.loading.set(true);
    this.error.set(null);
    this.orderService.getMyOrders('delivered', 1, 1).subscribe({
      next: (res) => {
        this.eligible.set((res.pagination?.total ?? 0) > 0);
        this.loading.set(false);
      },
      error: () => {
        this.eligible.set(null);
        this.error.set('Unable to verify review eligibility.');
        this.loading.set(false);
      },
    });
  }

  setRating(value: number): void {
    this.rating.set(value);
    this.error.set(null);
  }

  onCommentChange(value: string): void {
    this.comment.set(value);
    this.error.set(null);
  }

  createReview(): void {
    if (this.submitting()) {
      return;
    }
    if (this.eligible() === false) {
      this.error.set('You must have at least one delivered order to create a review.');
      return;
    }
    const rating = this.rating();
    if (!rating || rating < 1 || rating > 5) {
      this.error.set('Please select a rating between 1 and 5.');
      return;
    }
    const comment = this.comment();
    if (!comment || comment.trim().length < 3) {
      this.error.set('Comment must be at least 3 characters long.');
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    const payload: CreateReview = {
      rating,
      comment: comment.trim(),
    };

    this.reviewService.createReview(payload).subscribe({
      next: (res) => {
        const created = res.data;
        if (created) {
          this.review.set(created);
          this.success.set(true);
          this.editing.set(false);
        }
        this.submitting.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to create review. Please try again.');
        this.submitting.set(false);
      },
    });
  }

  startEdit(): void {
    const currentReview = this.review();
    if (!currentReview) {
      return;
    }
    this.editing.set(true);
    this.error.set(null);
    this.rating.set(currentReview.rating);
    this.comment.set(currentReview.comment);
  }

  cancelEdit(): void {
    this.editing.set(false);
    this.rating.set(this.review()?.rating ?? null);
    this.comment.set(this.review()?.comment ?? '');
    this.error.set(null);
  }

  updateReview(): void {
    if (this.submitting() || !this.review()) {
      return;
    }
    const currentReview = this.review();
    const rating = this.rating();
    if (!rating || rating < 1 || rating > 5) {
      this.error.set('Please select a rating between 1 and 5.');
      return;
    }
    const comment = this.comment();
    if (!comment || comment.trim().length < 3) {
      this.error.set('Comment must be at least 3 characters long.');
      return;
    }

    this.submitting.set(true);
    this.error.set(null);

    const payload: UpdateReview = {
      rating,
      comment: comment.trim(),
    };

    this.reviewService.updateReview(currentReview!._id, payload).subscribe({
      next: (res) => {
        const updated = res.data;
        if (updated) {
          this.review.set(updated);
          this.editing.set(false);
        }
        this.submitting.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to update review. Please try again.');
        this.submitting.set(false);
      },
    });
  }

  deleteReview(): void {
    if (this.deleteLoading() || !this.review()) {
      return;
    }
    this.pendingDelete.set(true);
  }

  confirmDeleteReview(): void {
    const currentReview = this.review();
    if (!this.pendingDelete() || this.deleteLoading() || !currentReview) return;
    this.pendingDelete.set(false);
    this.deleteLoading.set(true);
    this.error.set(null);

    this.reviewService.deleteReview(currentReview!._id).subscribe({
      next: () => {
        this.review.set(null);
        this.success.set(false);
        this.deleteLoading.set(false);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'Failed to delete review. Please try again.');
        this.deleteLoading.set(false);
      },
    });
  }

  cancelDeleteReview(): void { this.pendingDelete.set(false); }

  goToTestimonials(): void {
    this.router.navigate(['/testimonials']);
  }

  readonly stars = [1, 2, 3, 4, 5];
}
