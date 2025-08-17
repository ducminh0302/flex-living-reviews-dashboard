import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { propertyApi, reviewApi, healthApi } from '../services/api';

// Query Keys
export const queryKeys = {
  properties: ['properties'],
  property: (id: string) => ['property', id],
  hostawayReviews: (params?: any) => ['hostaway-reviews', params],
  propertyReviews: (propertyId: string, params?: any) => ['property-reviews', propertyId, params],
  publicReviews: (propertyId: string, params?: any) => ['public-reviews', propertyId, params],
  health: ['health'],
};

// Property Hooks
export const useProperties = () => {
  return useQuery({
    queryKey: queryKeys.properties,
    queryFn: propertyApi.getProperties,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

export const useProperty = (id: string) => {
  return useQuery({
    queryKey: queryKeys.property(id),
    queryFn: () => propertyApi.getProperty(id),
    enabled: !!id,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Review Hooks
export const useHostawayReviews = (params?: {
  page?: number;
  limit?: number;
  propertyId?: string;
}) => {
  return useQuery({
    queryKey: queryKeys.hostawayReviews(params),
    queryFn: () => reviewApi.getHostawayReviews(params),
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};

export const usePropertyReviews = (
  propertyId: string,
  params?: { page?: number; limit?: number }
) => {
  return useQuery({
    queryKey: queryKeys.propertyReviews(propertyId, params),
    queryFn: () => reviewApi.getPropertyReviews(propertyId, params),
    enabled: !!propertyId,
    staleTime: 2 * 60 * 1000, // 2 minutes
  });
};

export const usePublicReviews = (
  propertyId: string,
  params?: { page?: number; limit?: number }
) => {
  return useQuery({
    queryKey: queryKeys.publicReviews(propertyId, params),
    queryFn: () => reviewApi.getPublicReviews(propertyId, params),
    enabled: !!propertyId,
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
};

// Mutation Hooks
export const useToggleReviewDisplay = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reviewId, selectedForDisplay }: {
      reviewId: string;
      selectedForDisplay: boolean;
    }) => reviewApi.toggleReviewDisplay(reviewId, selectedForDisplay),
    onSuccess: () => {
      // Invalidate and refetch review queries
      queryClient.invalidateQueries({ queryKey: ['hostaway-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['property-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['public-reviews'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.properties });
    },
  });
};

export const useBulkToggleReviews = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ reviewIds, selectedForDisplay }: {
      reviewIds: string[];
      selectedForDisplay: boolean;
    }) => reviewApi.bulkToggleReviews(reviewIds, selectedForDisplay),
    onSuccess: () => {
      // Invalidate and refetch all review-related queries
      queryClient.invalidateQueries({ queryKey: ['hostaway-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['property-reviews'] });
      queryClient.invalidateQueries({ queryKey: ['public-reviews'] });
      queryClient.invalidateQueries({ queryKey: queryKeys.properties });
    },
  });
};

// Health Check Hook
export const useHealth = () => {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: healthApi.check,
    refetchInterval: 30 * 1000, // 30 seconds
    staleTime: 10 * 1000, // 10 seconds
  });
};
