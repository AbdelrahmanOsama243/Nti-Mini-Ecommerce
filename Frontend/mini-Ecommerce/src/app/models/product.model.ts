export interface ProductCategory {
  mainCategory: string;
  subCategory: string;
}

export type Season = 'spring' | 'summer' | 'autumn' | 'winter' | 'all_seasons';

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  images: string[];
  videos: string[];
  categories: ProductCategory[];
  seasons: Season[];
  isNew: boolean;
  isBestSeller: boolean;
  isVisible: boolean;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProduct {
  name: string;
  description: string;
  price: number;
  stock: number;
  images?: string[];
  videos?: string[];
  categories: ProductCategory[];
  seasons: Season[];
  isNew?: boolean;
  isBestSeller?: boolean;
  isVisible?: boolean;
}

export interface UpdateProduct {
  name?: string;
  description?: string;
  price?: number;
  stock?: number;
  images?: string[];
  videos?: string[];
  categories?: ProductCategory[];
  seasons?: Season[];
  isNew?: boolean;
  isBestSeller?: boolean;
  isVisible?: boolean;
}

export interface UpdateProductStock {
  stock: number;
}

export interface ProductFilters {
  page?: number;
  limit?: number;
  search?: string;
  mainCategory?: string;
  subCategory?: string;
  season?: Season;
  isNew?: boolean;
  isBestSeller?: boolean;
  isVisible?: boolean;
}

export interface AdminProductFilters extends ProductFilters {
  isDeleted?: boolean;
}
