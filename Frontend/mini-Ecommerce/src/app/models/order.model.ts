export type OrderStatus =
  | 'pending'
  | 'prepared'
  | 'shipped'
  | 'delivered'
  | 'canceled'
  | 'rejected'
  | 'refunded';

export interface OrderItem {
  product: string | { _id?: string; name?: string; images?: string[] };
  quantity: number;
  price: number;
  previousPrice: number | null;
  isPriceChanged: boolean;
  isChanged: boolean;
}

export interface Order {
  _id: string;
  userId: string | { _id?: string; name?: string; email?: string };
  products: OrderItem[];
  shippingAddress: string | { address?: string };
  shippingAddressSnapshot?: string;
  phoneNumber: string | { number?: string };
  phoneNumberSnapshot?: string;
  status: OrderStatus;
  canceledBy: 'admin' | 'user' | null;
  rejectedBy: 'user' | null;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type PendingOrder = Pick<
  Order,
  '_id' | 'userId' | 'products' | 'shippingAddress' | 'shippingAddressSnapshot' |
  'phoneNumber' | 'phoneNumberSnapshot' | 'status' | 'createdAt' | 'updatedAt'
>;
