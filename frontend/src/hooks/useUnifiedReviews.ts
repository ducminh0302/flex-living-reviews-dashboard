// React hooks for unified reviews using TanStack Query

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  UnifiedReviewsService, 
  toggleUnifiedReviewDisplay, 
  bulkToggleUnifiedReviews,
  searchUnifiedReviews 
} from '../services/unifiedReviewsService';
import { UnifiedReviewsResponse } from '../types/unifiedReviews';

// Query Keys
export const unifiedReviewQueryKeys = {
  all: ['unified-reviews'] as const,
  property: (propertyId: string) => [...unifiedReviewQueryKeys.all, 'property', propertyId] as const,
  propertyWithOptions: (propertyId: string, options: any) => [...unifiedReviewQueryKeys.property(propertyId), options] as const,
  public: (propertyId: string) => [...unifiedReviewQueryKeys.all, 'public', propertyId] as const,
  search: (propertyId: string, query: string) => [...unifiedReviewQueryKeys.all, 'search', propertyId, query] as const,
};

// Hook to get unified reviews for a property
export const useUnifiedReviews = (
  propertyId: string,
  options: {
    includeGoogle?: boolean;
    includeHostaway?: boolean;
    page?: number;
    limit?: number;
    enabled?: boolean;
  } = {}
) => {
  const { enabled = true, ...queryOptions } = options;

  return useQuery({
    queryKey: unifiedReviewQueryKeys.propertyWithOptions(propertyId, queryOptions),
    queryFn: () => UnifiedReviewsService.getUnifiedReviews(propertyId, queryOptions),
    enabled: enabled && !!propertyId,
    staleTime: 2 * 60 * 1000, // 2 minutes
    retry: (failureCount, error: any) => {
      // Don't retry if it's a 404 (property not found)
      if (error?.response?.status === 404) {
        return false;
      }
      return failureCount < 3;
    }
  });
};

// Hook to get public unified reviews (only selected ones)
export const usePublicUnifiedReviews = (
  propertyId: string,
  options: {
    includeGoogle?: boolean;
    page?: number;
    limit?: number;
    enabled?: boolean;
  } = {}
) => {
  const { enabled = true, ...queryOptions } = options;

  return useQuery({
    queryKey: [...unifiedReviewQueryKeys.public(propertyId), queryOptions],
    queryFn: () => UnifiedReviewsService.getPublicUnifiedReviews(propertyId, queryOptions),
    enabled: enabled && !!propertyId,
    staleTime: 5 * 60 * 1000, // 5 minutes (public data changes less frequently)
  });
};

// Hook to search unified reviews
export const useUnifiedReviewsSearch = (
  propertyId: string,
  searchQuery: string,
  options: {
    includeGoogle?: boolean;
    sources?: string[];
    minRating?: number;
    maxRating?: number;
    enabled?: boolean;
  } = {}
) => {
  const { enabled = true, ...searchOptions } = options;

  return useQuery({
    queryKey: unifiedReviewQueryKeys.search(propertyId, searchQuery),
    queryFn: () => searchUnifiedReviews(propertyId, searchQuery, searchOptions),
    enabled: enabled && !!propertyId && !!searchQuery.trim(),
    staleTime: 1 * 60 * 1000, // 1 minute
  });
};

// Mutation hook to toggle review display status
export const useToggleUnifiedReviewDisplay = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reviewId, selectedForDisplay }: {
      reviewId: string;
      selectedForDisplay: boolean;
    }) => toggleUnifiedReviewDisplay(reviewId, selectedForDisplay),
    
    onMutate: async ({ reviewId, selectedForDisplay }) => {
      // Optimistic update
      const queryKeys = queryClient.getQueryCache().getAll()
        .filter(query => query.queryKey[0] === 'unified-reviews')
        .map(query => query.queryKey);

      const previousQueries: any[] = [];

      for (const queryKey of queryKeys) {
        // Cancel outgoing refetches
        await queryClient.cancelQueries({ queryKey });

        // Snapshot previous value
        const previousData = queryClient.getQueryData(queryKey);
        previousQueries.push({ queryKey, previousData });

        // Optimistically update
        if (previousData) {
          queryClient.setQueryData(queryKey, (old: UnifiedReviewsResponse | undefined) => {
            if (!old) return old;

            return {
              ...old,
              reviews: old.reviews.map(review =>
                review.id === reviewId
                  ? { ...review, selectedForDisplay }
                  : review
              ),
              statistics: {
                ...old.statistics,
                selectedReviews: selectedForDisplay
                  ? old.statistics.selectedReviews + 1
                  : old.statistics.selectedReviews - 1
              }
            };
          });
        }
      }

      return { previousQueries };
    },

    onError: (_err, _variables, context) => {
      // Rollback optimistic updates on error
      if (context?.previousQueries) {
        for (const { queryKey, previousData } of context.previousQueries) {
          queryClient.setQueryData(queryKey, previousData);
        }
      }
    },

    onSettled: () => {
      // Always refetch after mutation
      queryClient.invalidateQueries({ queryKey: unifiedReviewQueryKeys.all });
      // Also invalidate regular review queries
      queryClient.invalidateQueries({ queryKey: ['hostaway-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['property-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['public-reviews'] });
    },
  });
};

// Mutation hook for bulk toggle operations
export const useBulkToggleUnifiedReviews = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reviewIds, selectedForDisplay }: {
      reviewIds: string[];
      selectedForDisplay: boolean;
    }) => bulkToggleUnifiedReviews(reviewIds, selectedForDisplay),

    onMutate: async ({ reviewIds, selectedForDisplay }) => {
      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: unifiedReviewQueryKeys.all });

      // Snapshot previous values
      const queryKeys = queryClient.getQueryCache().getAll()
        .filter(query => query.queryKey[0] === 'unified-reviews')
        .map(query => query.queryKey);

      const previousQueries: any[] = [];

      for (const queryKey of queryKeys) {
        const previousData = queryClient.getQueryData(queryKey);
        previousQueries.push({ queryKey, previousData });

        // Optimistically update
        if (previousData) {
          queryClient.setQueryData(queryKey, (old: UnifiedReviewsResponse | undefined) => {
            if (!old) return old;

            const updatedReviews = old.reviews.map(review =>
              reviewIds.includes(review.id)
                ? { ...review, selectedForDisplay }
                : review
            );

            const selectedCount = updatedReviews.filter(r => r.selectedForDisplay).length;

            return {
              ...old,
              reviews: updatedReviews,
              statistics: {
                ...old.statistics,
                selectedReviews: selectedCount
              }
            };
          });
        }
      }

      return { previousQueries };
    },

    onError: (_err, _variables, context) => {
      // Rollback on error
      if (context?.previousQueries) {
        for (const { queryKey, previousData } of context.previousQueries) {
          queryClient.setQueryData(queryKey, previousData);
        }
      }
    },

    onSettled: () => {
      // Refetch all related queries
      queryClient.invalidateQueries({ queryKey: unifiedReviewQueryKeys.all });
      queryClient.invalidateQueries({ queryKey: ['hostaway-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['property-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['public-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['properties'] });
    },
  });
};

// Helper hook to check if Google reviews are available for a property
export const useGoogleReviewsAvailability = (propertyId: string) => {
  return useQuery({
    queryKey: ['google-availability', propertyId],
    queryFn: async () => {
      try {
        // Check if property has Google Place ID mapping
        const response = await fetch(`/api/properties/${propertyId}`);
        const data = await response.json();
        return {
          available: !!data.result?.googlePlaceId,
          placeId: data.result?.googlePlaceId
        };
      } catch {
        return { available: false, placeId: null };
      }
    },
    enabled: !!propertyId,
    staleTime: 10 * 60 * 1000, // 10 minutes
  });
};

// Helper hook to get unified review statistics
export const useUnifiedReviewsStats = (propertyId: string, includeGoogle = false) => {
  const { data, ...rest } = useUnifiedReviews(propertyId, { 
    includeGoogle,
    page: 1,
    limit: 1000 // Get all for accurate stats
  });

  return {
    data: data?.statistics,
    ...rest
  };
};

// Helper hook for manager dashboard - gets reviews with Google integration if available
export const useManagerUnifiedReviews = (
  propertyId: string,
  options: {
    page?: number;
    limit?: number;
    enabled?: boolean;
  } = {}
) => {
  const { data: googleAvailability } = useGoogleReviewsAvailability(propertyId);
  
  return useUnifiedReviews(propertyId, {
    ...options,
    includeGoogle: googleAvailability?.available || false,
    includeHostaway: true
  });
};
