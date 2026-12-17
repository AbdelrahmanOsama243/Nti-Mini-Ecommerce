export interface ProductStats {
  total: number;
  visible: number;
  hidden: number;
  lowStock: number;
}

export interface OrderStats {
  total: number;
  pending: number;
  prepared: number;
  shipped: number;
  delivered: number;
  canceled: number;
  rejected: number;
  refunded: number;
}

export interface CustomerStats {
  total: number;
}

export interface ReviewStats {
  total: number;
  hidden: number;
}

export interface DashboardStats {
  products: ProductStats;
  orders: OrderStats;
  customers: CustomerStats;
  reviews: ReviewStats;
}
