// Service for handling unified reviews from multiple sources

import { UnifiedReview, HostawayReview, GoogleReview, UnifiedReviewsResponse, ReviewStats } from '../types/unifiedReviews';
import { reviewApi } from './api';

// Convert original Hostaway review to unified format
export const convertHostawayToUnified = (review: any): HostawayReview => ({
  id: review.id.toString(),
  source: 'hostaway',
  rating: review.rating || 0,
  comment: review.publicReview || '',
  guestName: review.guestName || 'Anonymous',
  submittedAt: new Date(review.submittedAt),
  selectedForDisplay: review.selectedForDisplay,
  type: review.type || 'guest-to-host',
  status: review.status || 'published',
  publicReview: review.publicReview || '',
  reviewCategory: review.reviewCategory || [],
  listingName: review.listingName || '',
  channel: review.channel || 'hostaway',
  stayDate: review.stayDate ? new Date(review.stayDate) : undefined
});

// Convert Google review to unified format
export const convertGoogleToUnified = (review: any, placeId: string, placeName: string): GoogleReview => ({
  id: `google_${review.time}_${review.author_name.replace(/\s+/g, '_')}`,
  source: 'google',
  rating: review.rating || 0,
  comment: review.text || '',
  guestName: review.author_name || 'Anonymous',
  submittedAt: new Date(review.time * 1000), // Convert Unix timestamp
  selectedForDisplay: true, // Google reviews are automatically selected
  authorUrl: review.author_url,
  language: review.language,
  profilePhotoUrl: review.profile_photo_url,
  relativeTimeDescription: review.relative_time_description || '',
  timestamp: review.time,
  placeId,
  placeName
});

// Calculate unified review statistics
export const calculateUnifiedStats = (reviews: UnifiedReview[]): ReviewStats => {
  const total = reviews.length;
  const selected = reviews.filter(r => r.selectedForDisplay).length;
  const averageRating = total > 0 
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / total 
    : 0;

  // Source distribution
  const sourceDistribution = reviews.reduce((acc, review) => {
    acc[review.source] = (acc[review.source] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  // Rating distribution
  const ratingDistribution = reviews.reduce((acc, review) => {
    const rating = Math.floor(review.rating);
    acc[rating] = (acc[rating] || 0) + 1;
    return acc;
  }, {} as Record<number, number>);

  return {
    totalReviews: total,
    averageRating,
    sourceDistribution,
    ratingDistribution,
    selectedReviews: selected
  };
};

// Unified reviews service class
export class UnifiedReviewsService {
  // Fetch and merge reviews from all sources
  static async getUnifiedReviews(
    propertyId: string,
    options: {
      includeGoogle?: boolean;
      includeHostaway?: boolean;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<UnifiedReviewsResponse> {
    const {
      includeGoogle = false, // Default false since it requires API key
      includeHostaway = true,
      page = 1,
      limit = 20
    } = options;

    try {
      const allReviews: UnifiedReview[] = [];
      
      // Fetch Hostaway reviews
      if (includeHostaway) {
        const hostawayResponse = await reviewApi.getPropertyReviews(propertyId, {
          page: 1, // Fetch all for merging
          limit: 1000
        });
        
        const unifiedHostaway = hostawayResponse.reviews.map(convertHostawayToUnified);
        allReviews.push(...unifiedHostaway);
      }

      // Fetch Google reviews (if enabled and property has Google Place ID)
      if (includeGoogle) {
        try {
          // First get property info to find Google Place ID
          const propertyResponse = await fetch(`/api/properties/${propertyId}`);
          const propertyData = await propertyResponse.json();
          
          // Check if property has Google Place ID mapping (this would be stored in database)
          const googlePlaceId = propertyData.result?.googlePlaceId;
          
          if (googlePlaceId) {
            const googleResponse = await fetch(`/api/google-places/reviews/${googlePlaceId}`);
            const googleData = await googleResponse.json();
            
            if (googleData.success && googleData.data.reviews) {
              const unifiedGoogle = googleData.data.reviews.map((review: any) =>
                convertGoogleToUnified(review, googlePlaceId, googleData.data.place.name)
              );
              allReviews.push(...unifiedGoogle);
            }
          }
        } catch (error) {
          console.warn('Failed to fetch Google reviews:', error);
          // Continue without Google reviews
        }
      }

      // Sort all reviews by date (newest first)
      allReviews.sort((a, b) => 
        new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
      );

      // Apply pagination
      const startIndex = (page - 1) * limit;
      const endIndex = startIndex + limit;
      const paginatedReviews = allReviews.slice(startIndex, endIndex);

      // Calculate statistics
      const statistics = calculateUnifiedStats(allReviews);

      return {
        reviews: paginatedReviews,
        statistics,
        pagination: {
          page,
          limit,
          total: allReviews.length,
          totalPages: Math.ceil(allReviews.length / limit)
        }
      };
    } catch (error) {
      console.error('Failed to fetch unified reviews:', error);
      throw new Error('Failed to fetch reviews from all sources');
    }
  }

  // Get reviews for public display (only selected ones)
  static async getPublicUnifiedReviews(
    propertyId: string,
    options: {
      includeGoogle?: boolean;
      page?: number;
      limit?: number;
    } = {}
  ): Promise<UnifiedReviewsResponse> {
    const allReviews = await this.getUnifiedReviews(propertyId, options);
    
    // Filter to only selected reviews
    const publicReviews = allReviews.reviews.filter(review => review.selectedForDisplay);
    
    return {
      ...allReviews,
      reviews: publicReviews,
      statistics: calculateUnifiedStats(publicReviews)
    };
  }

  // Toggle review display status
  static async toggleReviewDisplay(reviewId: string, selectedForDisplay: boolean): Promise<void> {
    // Handle different review sources
    if (reviewId.startsWith('google_')) {
      // Google reviews are always displayed - this is a no-op for now
      // In a full implementation, you might store override preferences
      console.warn('Google reviews display status cannot be changed');
      return;
    } else {
      // Hostaway review - use existing API
      await reviewApi.toggleReviewDisplay(reviewId, selectedForDisplay);
    }
  }

  // Bulk toggle multiple reviews
  static async bulkToggleReviews(reviewIds: string[], selectedForDisplay: boolean): Promise<void> {
    const hostawayIds = reviewIds.filter(id => !id.startsWith('google_'));
    const googleIds = reviewIds.filter(id => id.startsWith('google_'));

    // Handle Hostaway reviews
    if (hostawayIds.length > 0) {
      await reviewApi.bulkToggleReviews(hostawayIds, selectedForDisplay);
    }

    // Handle Google reviews (currently no-op)
    if (googleIds.length > 0) {
      console.warn(`Cannot change display status for ${googleIds.length} Google reviews`);
    }
  }

  // Search reviews across all sources
  static async searchUnifiedReviews(
    propertyId: string,
    searchQuery: string,
    options: {
      includeGoogle?: boolean;
      sources?: string[];
      minRating?: number;
      maxRating?: number;
    } = {}
  ): Promise<UnifiedReview[]> {
    const allReviews = await this.getUnifiedReviews(propertyId, {
      includeGoogle: options.includeGoogle,
      page: 1,
      limit: 1000 // Get all for searching
    });

    let filtered = allReviews.reviews;

    // Apply search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(review =>
        review.comment.toLowerCase().includes(query) ||
        review.guestName.toLowerCase().includes(query)
      );
    }

    // Apply source filter
    if (options.sources && options.sources.length > 0) {
      filtered = filtered.filter(review => options.sources!.includes(review.source));
    }

    // Apply rating filter
    if (options.minRating !== undefined) {
      filtered = filtered.filter(review => review.rating >= options.minRating!);
    }
    if (options.maxRating !== undefined) {
      filtered = filtered.filter(review => review.rating <= options.maxRating!);
    }

    return filtered;
  }
}

// Export individual functions for convenience
export const getUnifiedReviews = UnifiedReviewsService.getUnifiedReviews;
export const getPublicUnifiedReviews = UnifiedReviewsService.getPublicUnifiedReviews;
export const toggleUnifiedReviewDisplay = UnifiedReviewsService.toggleReviewDisplay;
export const bulkToggleUnifiedReviews = UnifiedReviewsService.bulkToggleReviews;
export const searchUnifiedReviews = UnifiedReviewsService.searchUnifiedReviews;
