// API Response Types
export interface ApiResponse<T> {
  status: 'success' | 'error';
  result?: T;
  message?: string;
  error?: string;
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Property Types
export interface Property {
  id: string;
  name: string;
  address: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  reviewStats: {
    totalReviews: number;
    selectedReviews: number;
    averageRating: number;
    categoryAverages: {
      category: string;
      average: number;
    }[];
  };
}

// Review Types
export interface ReviewCategory {
  id: string;
  category: string;
  rating: number;
}

export interface ReviewSelection {
  id: string;
  selectedForDisplay: boolean;
  selectedBy: string | null;
  selectedAt: string | null;
}

export interface Review {
  id: string;
  propertyId: string;
  type: string;
  status: string;
  rating: number | null;
  publicReview: string;
  guestName: string;
  channel: string;
  submittedAt: string;
  categories: ReviewCategory[];
  selectedForDisplay: boolean;
  // Hostaway format compatibility
  hostawayId?: number;
  listingName?: string;
  propertyAddress?: string | null;
  reviewId?: string;
}

// Hostaway API Response (for compatibility)
export interface HostawayReview {
  id: number;
  type: string;
  status: string;
  rating: number | null;
  publicReview: string;
  reviewCategory: {
    category: string;
    rating: number;
  }[];
  submittedAt: string;
  guestName: string;
  listingName: string;
  // Additional normalized fields
  propertyId: string;
  propertyAddress: string | null;
  channel: string;
  selectedForDisplay: boolean;
  reviewId: string;
}

// Filter Types
export interface ReviewFilters {
  propertyId?: string;
  rating?: {
    min: number;
    max: number;
  };
  category?: string;
  channel?: string;
  dateRange?: {
    from: string;
    to: string;
  };
  selectedForDisplay?: boolean;
  search?: string;
}

// Statistics Types
export interface ReviewStatistics {
  totalReviews: number;
  averageRating: number;
  categoryAverages?: { [category: string]: number };
  ratingDistribution?: { [rating: number]: number };
  selectedForDisplay?: number;
}
