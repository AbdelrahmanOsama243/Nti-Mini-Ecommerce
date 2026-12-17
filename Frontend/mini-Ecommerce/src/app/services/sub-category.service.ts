import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, EMPTY } from 'rxjs';
import { expand, reduce } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { SubCategory, CreateSubCategory, UpdateSubCategory } from '../models/category.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({ providedIn: 'root' })
export class SubCategoryService {
  private apiUrl = `${environment.apiUrl}/sub-categories`;
  private readonly http = inject(HttpClient);
  getAll(mainCategoryId?: string, page = 1, limit = 10) {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (mainCategoryId) {
      params = params.set('mainCategoryId', mainCategoryId);
    }
    return this.http.get<ApiResponse<SubCategory[]>>(this.apiUrl, { params });
  }

  getAdminAll(mainCategoryId?: string, page = 1, limit = 10) {
    let params = new HttpParams().set('page', page).set('limit', limit);
    if (mainCategoryId) {
      params = params.set('mainCategoryId', mainCategoryId);
    }
    return this.http.get<ApiResponse<SubCategory[]>>(`${this.apiUrl}/admin`, { params });
  }

  /**
   * Loads every non-deleted SubCategory across all backend pages.
   * Used by the admin product form category selector.
   */
  getAllForSelection(): Observable<SubCategory[]> {
    return this.fetchSelectionPage(1).pipe(
      expand((res) => {
        const pagination = res.pagination;
        if (pagination && pagination.page < pagination.totalPages) {
          return this.fetchSelectionPage(pagination.page + 1);
        }
        return EMPTY;
      }),
      reduce((all, res) => all.concat((res.data ?? []).filter((c) => !c.isDeleted)), [] as SubCategory[]),
    );
  }

  private fetchSelectionPage(page: number) {
    const params = new HttpParams().set('page', page).set('limit', 100);
    return this.http.get<ApiResponse<SubCategory[]>>(`${this.apiUrl}/admin`, { params });
  }

  getById(id: string) {
    return this.http.get<ApiResponse<SubCategory>>(`${this.apiUrl}/${id}`);
  }

  getAdminById(id: string) {
    return this.http.get<ApiResponse<SubCategory>>(`${this.apiUrl}/admin/${id}`);
  }

  // ---------- Admin sub-category operations ----------

  createSubCategory(payload: CreateSubCategory) {
    return this.http.post<ApiResponse<SubCategory>>(this.apiUrl, payload);
  }

  updateSubCategory(id: string, payload: UpdateSubCategory) {
    return this.http.patch<ApiResponse<SubCategory>>(`${this.apiUrl}/${id}`, payload);
  }

  toggleSubCategoryVisibility(id: string) {
    return this.http.patch<ApiResponse<SubCategory>>(`${this.apiUrl}/${id}/visibility`, {});
  }

  deleteSubCategory(id: string) {
    return this.http.delete<ApiResponse<SubCategory>>(`${this.apiUrl}/${id}`);
  }
}
