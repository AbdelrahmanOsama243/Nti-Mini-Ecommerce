export interface Address {
  _id: string;
  userId?: string;
  address: string;
  isDefault: boolean;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAddress {
  address: string;
  isDefault?: boolean;
}

export interface UpdateAddress {
  address?: string;
  isDefault?: boolean;
}
