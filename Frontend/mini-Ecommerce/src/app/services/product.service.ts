import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { Product, CreateProduct, UpdateProduct, UpdateProductStock, ProductFilters, AdminProductFilters } from '../models/product.model';
import { ApiResponse } from '../models/api-response.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private apiUrl = `${environment.apiUrl}/products`;
  private readonly http = inject(HttpClient);

  getProducts(filters: ProductFilters = {}) {
    let httpParams = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    });
    return this.http.get<ApiResponse<Product[]>>(this.apiUrl, { params: httpParams });
  }

  private withProductData(res: ApiResponse<Product> & { product?: Product }): ApiResponse<Product> {
    return { ...res, data: res.product ?? res.data };
  }

  getProductById(id: string) {
    return this.http
      .get<ApiResponse<Product> & { product?: Product }>(`${this.apiUrl}/${id}`)
      .pipe(map((res) => this.withProductData(res)));
  }

  getNewArrivals(page = 1, limit = 10) {
    return this.getProducts({ isNew: true, page, limit });
  }

  getBestSellers(page = 1, limit = 10) {
    return this.getProducts({ isBestSeller: true, page, limit });
  }

  getByMainCategory(mainCategoryId: string, page = 1, limit = 10) {
    return this.getProducts({ mainCategory: mainCategoryId, page, limit });
  }

  getBySubCategory(mainCategoryId: string, subCategoryId: string, page = 1, limit = 10) {
    return this.getProducts({ mainCategory: mainCategoryId, subCategory: subCategoryId, page, limit });
  }

  getBySeason(season: string, page = 1, limit = 10) {
    return this.getProducts({ season: season as any, page, limit });
  }

  search(query: string, page = 1, limit = 10) {
    return this.getProducts({ search: query, page, limit });
  }

  // ---------- Admin product operations ----------

  getAdminProducts(filters: AdminProductFilters = {}) {
    let httpParams = new HttpParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    });
    return this.http.get<ApiResponse<Product[]>>(`${this.apiUrl}/admin`, { params: httpParams });
  }

  getAdminProductById(id: string) {
    return this.http
      .get<ApiResponse<Product> & { product?: Product }>(`${this.apiUrl}/admin/${id}`)
      .pipe(map((res) => this.withProductData(res)));
  }

  createProduct(payload: CreateProduct) {
    return this.http
      .post<ApiResponse<Product> & { product?: Product }>(this.apiUrl, payload)
      .pipe(map((res) => this.withProductData(res)));
  }

  updateProduct(id: string, payload: UpdateProduct) {
    return this.http
      .patch<ApiResponse<Product> & { product?: Product }>(`${this.apiUrl}/${id}`, payload)
      .pipe(map((res) => this.withProductData(res)));
  }

  toggleVisibility(id: string) {
    return this.http
      .patch<ApiResponse<Product> & { product?: Product }>(`${this.apiUrl}/${id}/visibility`, {})
      .pipe(map((res) => this.withProductData(res)));
  }

  updateStock(id: string, payload: UpdateProductStock) {
    return this.http
      .patch<ApiResponse<Product> & { product?: Product }>(`${this.apiUrl}/${id}/stock`, payload)
      .pipe(map((res) => this.withProductData(res)));
  }

  deleteProduct(id: string) {
    return this.http.delete<ApiResponse<Product>>(`${this.apiUrl}/${id}`);
  }

  addProductMedia(productId: string, formData: FormData) {
    return this.http
      .post<ApiResponse<Product> & { product?: Product }>(`${this.apiUrl}/${productId}/media`, formData)
      .pipe(map((res) => this.withProductData(res)));
  }

  replaceProductMedia(productId: string, formData: FormData, oldPath: string) {
    formData.append('oldPath', oldPath);
    return this.http
      .patch<ApiResponse<Product> & { product?: Product }>(`${this.apiUrl}/${productId}/media`, formData)
      .pipe(map((res) => this.withProductData(res)));
  }

  deleteProductMedia(productId: string, type: 'image' | 'video', filePath: string) {
    return this.http.delete<ApiResponse<Product>>(`${this.apiUrl}/${productId}/media`, {
      body: { type, filePath },
    }).pipe(map((res) => this.withProductData(res)));
  }
}
