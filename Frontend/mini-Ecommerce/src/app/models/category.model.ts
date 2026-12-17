export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface SubCategory {
  _id: string;
  maincategory: string;
  name: string;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  isVisible?: boolean;
}

export interface MainCategory {
  _id: string;
  name: string;
  subcategories: string[] | SubCategory[];
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
  isVisible?: boolean;
}

export interface CreateMainCategory {
  name: string;
}

export interface UpdateMainCategory {
  name?: string;
}

export interface CreateSubCategory {
  name: string;
  mainCategoryIds: string[];
}

export interface UpdateSubCategory {
  name?: string;
}
