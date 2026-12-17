import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { DashboardStats } from '../models/dashboard.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private apiUrl = `${environment.apiUrl}/admin/stats`;
  private readonly http = inject(HttpClient);

  getStats() {
    return this.http.get<ApiResponse<DashboardStats>>(this.apiUrl);
  }
}
