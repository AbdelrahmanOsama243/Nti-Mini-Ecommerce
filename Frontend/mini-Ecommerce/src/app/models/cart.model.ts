export interface CartItem {
  product: string | { _id?: string; name?: string; images?: string[]; stock?: number; isVisible?: boolean; isDeleted?: boolean };
  quantity: number;
  price: number;
  previousPrice: number | null;
  isPriceChanged: boolean;
}

export interface Cart {
  _id: string;
  userId?: string;
  products: CartItem[];
  revision?: number;
  isDeleted?: boolean;
  deletedAt?: string | null;
}
