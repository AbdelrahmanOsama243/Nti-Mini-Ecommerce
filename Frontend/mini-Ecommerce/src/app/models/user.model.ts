export type UserRole = 'customer' | 'admin';

export interface Address {
  _id: string;
  address: string;
  isDefault: boolean;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PhoneNumber {
  _id: string;
  number: string;
  isDefault: boolean;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  addresses: string[] | Address[];
  phoneNumbers: string[] | PhoneNumber[];
  isDeleted?: boolean;
  deletedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateUser {
  name?: string;
}

export interface UserListItem {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}
