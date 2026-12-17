import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { Review, CreateReview, UpdateReview, ReviewQuery } from '../models/review.model';
import { ApiResponse } from '../models/api-response.model';
import { map } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly apiUrl = `${environment.apiUrl}/reviews`;
  private readonly http = inject(HttpClient);

  getReviews(query: ReviewQuery = {}) {
    let params = new HttpParams();
    if (query.page) {
      params = params.set('page', String(query.page));
    }
    if (query.limit) {
      params = params.set('limit', String(query.limit));
    }
    return this.http.get<ApiResponse<Review[]>>(this.apiUrl, { params });
  }

  createReview(payload: CreateReview) {
    return this.http.post<ApiResponse<Review>>(`${this.apiUrl}/`, payload).pipe(
      map((res) => ({ ...res, data: (res as any).review ?? res.data })),
    );
  }

  updateReview(reviewId: string, payload: UpdateReview) {
    return this.http.patch<ApiResponse<Review>>(`${this.apiUrl}/${reviewId}`, payload).pipe(
      map((res) => ({ ...res, data: (res as any).review ?? res.data })),
    );
  }

  deleteReview(reviewId: string) {
    return this.http.delete<ApiResponse<Review>>(`${this.apiUrl}/${reviewId}`).pipe(
      map((res) => ({ ...res, data: (res as any).review ?? res.data })),
    );
  }

  getAllReviews(query: ReviewQuery = {}) {
    let params = new HttpParams();
    if (query.page) {
      params = params.set('page', String(query.page));
    }
    if (query.limit) {
      params = params.set('limit', String(query.limit));
    }
    return this.http.get<ApiResponse<Review[]>>(`${this.apiUrl}/admin/all-reviews`, { params });
  }

  toggleReviewVisibility(reviewId: string) {
    return this.http.patch<ApiResponse<Review>>(`${this.apiUrl}/admin/${reviewId}/visibility`, {}).pipe(
      map((res) => ({ ...res, data: (res as any).review ?? res.data })),
    );
  }

  deleteReviewAdmin(reviewId: string) {
    return this.http.delete<ApiResponse<Review>>(`${this.apiUrl}/admin/${reviewId}`).pipe(
      map((res) => ({ ...res, data: (res as any).review ?? res.data })),
    );
  }
}