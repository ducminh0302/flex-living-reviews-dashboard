// Unified review types to support multiple sources (Hostaway, Google, etc.)

export type ReviewSource = 'hostaway' | 'google' | 'airbnb' | 'booking' | 'direct';

export interface BaseReview {
  id: string;
  source: ReviewSource;
  rating: number;
  comment: string;
  guestName: string;
  submittedAt: Date;
  selectedForDisplay?: boolean;
}

// Hostaway review (existing structure)
export interface HostawayReview extends BaseReview {
  source: 'hostaway';
  type: string;
  status: string;
  publicReview: string;
  reviewCategory: Array<{
    category: string;
    rating: number;
  }>;
  listingName: string;
  channel: string;
  stayDate?: Date;
}

// Google review structure  
export interface GoogleReview extends BaseReview {
  source: 'google';
  authorUrl?: string;
  language?: string;
  profilePhotoUrl?: string;
  relativeTimeDescription: string;
  timestamp: number;
  placeId: string;
  placeName: string;
}

// Unified review type
export type UnifiedReview = HostawayReview | GoogleReview;

export interface ReviewStats {
  totalReviews: number;
  averageRating: number;
  sourceDistribution: Record<ReviewSource, number>;
  ratingDistribution: Record<number, number>;
  selectedReviews: number;
}

export interface UnifiedReviewsResponse {
  reviews: UnifiedReview[];
  statistics: ReviewStats;
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ReviewFilters {
  sources: ReviewSource[];
  minRating: number;
  maxRating: number;
  dateRange: {
    start: Date | null;
    end: Date | null;
  };
  showSelected: 'all' | 'selected' | 'unselected';
  searchQuery: string;
}

// Helper functions
export const getReviewSourceIcon = (source: ReviewSource): string => {
  switch (source) {
    case 'hostaway':
      return '🏠';
    case 'google':
      return '🌍';
    case 'airbnb':
      return '🏡';
    case 'booking':
      return '🏨';
    case 'direct':
      return '📧';
    default:
      return '⭐';
  }
};

export const getReviewSourceColor = (source: ReviewSource): string => {
  switch (source) {
    case 'hostaway':
      return 'bg-blue-100 text-blue-800';
    case 'google':
      return 'bg-green-100 text-green-800';
    case 'airbnb':
      return 'bg-pink-100 text-pink-800';
    case 'booking':
      return 'bg-purple-100 text-purple-800';
    case 'direct':
      return 'bg-gray-100 text-gray-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

export const getReviewSourceLabel = (source: ReviewSource): string => {
  switch (source) {
    case 'hostaway':
      return 'Hostaway';
    case 'google':
      return 'Google Reviews';
    case 'airbnb':
      return 'Airbnb';
    case 'booking':
      return 'Booking.com';
    case 'direct':
      return 'Direct';
    default:
      return 'Unknown';
  }
};
