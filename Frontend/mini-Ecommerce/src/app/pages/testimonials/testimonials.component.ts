import { Component, inject, signal, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ReviewService } from '../../services/review.service';
import { Review } from '../../models/review.model';
import { DatePipe } from '@angular/common';

@Component({
  selector: 'app-testimonials',
  imports: [DatePipe],
  templateUrl: './testimonials.component.html',
  styleUrl: './testimonials.component.css'
})
export class TestimonialsComponent implements OnInit {
  private readonly reviewService = inject(ReviewService);
  private readonly router = inject(Router);

  loading = signal(false);
  error = signal<string | null>(null);
  reviews = signal<Review[]>([]);
  page = signal(1);
  limit = signal(10);
  totalPages = signal(0);
  total = signal(0);
  private requestId = 0;

  ngOnInit(): void {
    this.loadReviews();
  }

  loadReviews(): void {
    const requestId = ++this.requestId;
    this.loading.set(true);
    this.error.set(null);
    this.reviewService.getReviews({ page: this.page(), limit: this.limit() }).subscribe({
      next: (res) => {
        if (requestId !== this.requestId) return;
        this.reviews.set(res.data ?? []);
        this.total.set(res.pagination?.total ?? 0);
        this.totalPages.set(res.pagination?.totalPages ?? 0);
        this.loading.set(false);
      },
      error: (err) => {
        if (requestId !== this.requestId) return;
        this.reviews.set([]);
        this.error.set(err.error?.message || 'Failed to load testimonials.');
        this.loading.set(false);
      },
    });
  }

  goToPage(newPage: number): void {
    if (newPage < 1 || newPage > this.totalPages()) {
      return;
    }
    this.page.set(newPage);
    this.loadReviews();
  }

  goToCreateReview(): void {
    this.router.navigate(['/reviews/create']);
  }

  hasReviews(): boolean {
    return this.reviews().length > 0;
  }

  customerName(review: Review): string {
    return 'Customer';
  }
}
