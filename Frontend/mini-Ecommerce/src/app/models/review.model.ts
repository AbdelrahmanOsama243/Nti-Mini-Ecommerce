export interface Review {
  _id: string;
  userId: string;
  rating: number;
  comment: string;
  isVisible: boolean;
  isDeleted: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateReview {
  rating: number;
  comment: string;
}

export interface UpdateReview {
  rating?: number;
  comment?: string;
}

export interface ReviewQuery {
  page?: number;
  limit?: number;
}
