export interface PhoneNumber {
  _id: string;
  userId?: string;
  number: string;
  isDefault: boolean;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePhoneNumber {
  number: string;
  isDefault?: boolean;
}

export interface UpdatePhoneNumber {
  number?: string;
  isDefault?: boolean;
}
