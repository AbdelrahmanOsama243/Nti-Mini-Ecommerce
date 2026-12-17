import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, EMPTY } from 'rxjs';
import { expand, reduce } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { MainCategory, CreateMainCategory, UpdateMainCategory } from '../models/category.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({ providedIn: 'root' })
export class MainCategoryService {
  private apiUrl = `${environment.apiUrl}/main-categories`;
  private readonly http = inject(HttpClient);
  getAll(page = 1, limit = 10) {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<ApiResponse<MainCategory[]>>(this.apiUrl, { params });
  }

  getAdminAll(page = 1, limit = 10) {
    const params = new HttpParams().set('page', page).set('limit', limit);
    return this.http.get<ApiResponse<MainCategory[]>>(`${this.apiUrl}/admin`, { params });
  }

  /**
   * Loads every non-deleted MainCategory across all backend pages.
   * Used by the admin product form category selector.
   */
  getAllForSelection(): Observable<MainCategory[]> {
    return this.fetchSelectionPage(1).pipe(
      expand((res) => {
        const pagination = res.pagination;
        if (pagination && pagination.page < pagination.totalPages) {
          return this.fetchSelectionPage(pagination.page + 1);
        }
        return EMPTY;
      }),
      reduce((all, res) => all.concat((res.data ?? []).filter((c) => !c.isDeleted)), [] as MainCategory[]),
    );
  }

  private fetchSelectionPage(page: number) {
    const params = new HttpParams().set('page', page).set('limit', 100);
    return this.http.get<ApiResponse<MainCategory[]>>(`${this.apiUrl}/admin`, { params });
  }

  getById(id: string) {
    return this.http.get<ApiResponse<MainCategory>>(`${this.apiUrl}/${id}`);
  }

  getAdminById(id: string) {
    return this.http.get<ApiResponse<MainCategory>>(`${this.apiUrl}/admin/${id}`);
  }

  // ---------- Admin main-category operations ----------

  createMainCategory(payload: CreateMainCategory) {
    return this.http.post<ApiResponse<MainCategory>>(this.apiUrl, payload);
  }

  updateMainCategory(id: string, payload: UpdateMainCategory) {
    return this.http.patch<ApiResponse<MainCategory>>(`${this.apiUrl}/${id}`, payload);
  }

  toggleMainCategoryVisibility(id: string) {
    return this.http.patch<ApiResponse<MainCategory>>(`${this.apiUrl}/${id}/visibility`, {});
  }

  deleteMainCategory(id: string) {
    return this.http.delete<ApiResponse<MainCategory>>(`${this.apiUrl}/${id}`);
  }
}
