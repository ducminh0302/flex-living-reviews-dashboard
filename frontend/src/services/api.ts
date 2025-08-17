import axios from 'axios';
import { ApiResponse, Property, Review, HostawayReview } from '../types/api';
import { ErrorHandler, retryWithBackoff } from '../utils/errorHandling';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3001/api',
  timeout: 15000, // Increased timeout for better UX
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor for adding auth token (when implemented)
api.interceptors.request.use(
  (config) => {
    // Add request ID for debugging
    config.headers['X-Request-ID'] = crypto.randomUUID();
    
    // TODO: Add JWT token when auth is implemented
    // const token = localStorage.getItem('authToken');
    // if (token) {
    //   config.headers.Authorization = `Bearer ${token}`;
    // }
    return config;
  },
  (error) => {
    console.error('Request interceptor error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for enhanced error handling
api.interceptors.response.use(
  (response) => {
    // Log successful requests in development
    if (import.meta.env.DEV) {
      console.log(`✅ API Success: ${response.config.method?.toUpperCase()} ${response.config.url}`);
    }
    return response;
  },
  (error) => {
    const appError = ErrorHandler.parseError(error);
    const requestId = error.config?.headers?.['X-Request-ID'];
    
    console.error('❌ API Error:', {
      requestId,
      url: error.config?.url,
      method: error.config?.method,
      status: error.response?.status,
      error: appError,
    });

    // Enhance error with request context
    error.appError = appError;
    error.requestId = requestId;
    
    return Promise.reject(error);
  }
);

// Enhanced API call wrapper with retry logic
const apiCall = async <T>(
  apiFunction: () => Promise<any>,
  context: string,
  retryEnabled: boolean = true
): Promise<T> => {
  if (retryEnabled) {
    return retryWithBackoff(apiFunction, 3, context);
  }
  return apiFunction();
};

// Property API
export const propertyApi = {
  // Get all properties with review statistics
  getProperties: async (): Promise<Property[]> => {
    return apiCall(
      async () => {
        const response = await api.get<ApiResponse<Property[]>>('/properties');
        return response.data.result || [];
      },
      'getProperties'
    );
  },

  // Get specific property with detailed statistics
  getProperty: async (id: string): Promise<Property | null> => {
    return apiCall(
      async () => {
        const response = await api.get<ApiResponse<Property>>(`/properties/${id}`);
        return response.data.result || null;
      },
      `getProperty(${id})`
    );
  },
};

// Review API
export const reviewApi = {
  // Get reviews from Hostaway (mock) - REQUIRED endpoint
  getHostawayReviews: async (params?: {
    page?: number;
    limit?: number;
    propertyId?: string;
  }): Promise<{ reviews: HostawayReview[]; pagination: any }> => {
    return apiCall(
      async () => {
        const response = await api.get<ApiResponse<HostawayReview[]>>('/reviews/hostaway', {
          params: {
            page: params?.page || 1,
            limit: params?.limit || 10,
            propertyId: params?.propertyId,
          },
        });
        return {
          reviews: response.data.result || [],
          pagination: response.data.pagination || {},
        };
      },
      'getHostawayReviews'
    );
  },

  // Get reviews for a specific property
  getPropertyReviews: async (
    propertyId: string,
    params?: { page?: number; limit?: number }
  ): Promise<{ reviews: Review[]; statistics: any; pagination: any }> => {
    return apiCall(
      async () => {
        const response = await api.get<ApiResponse<{
          reviews: Review[];
          statistics: any;
        }>>(`/reviews/${propertyId}`, {
          params: {
            page: params?.page || 1,
            limit: params?.limit || 20,
          },
        });
        return {
          reviews: response.data.result?.reviews || [],
          statistics: response.data.result?.statistics || {},
          pagination: response.data.pagination || {},
        };
      },
      `getPropertyReviews(${propertyId})`
    );
  },

  // Get public reviews for a property
  getPublicReviews: async (
    propertyId: string,
    params?: { page?: number; limit?: number }
  ): Promise<{ reviews: Review[]; statistics: any; pagination: any }> => {
    return apiCall(
      async () => {
        const response = await api.get<ApiResponse<{
          reviews: Review[];
          statistics: any;
        }>>(`/reviews/public/${propertyId}`, {
          params: {
            page: params?.page || 1,
            limit: params?.limit || 10,
          },
        });
        return {
          reviews: response.data.result?.reviews || [],
          statistics: response.data.result?.statistics || {},
          pagination: response.data.pagination || {},
        };
      },
      `getPublicReviews(${propertyId})`
    );
  },

  // Toggle review display status
  toggleReviewDisplay: async (
    reviewId: string,
    selectedForDisplay: boolean
  ): Promise<void> => {
    return apiCall(
      async () => {
        await api.patch(`/reviews/${reviewId}/display`, {
          selectedForDisplay,
        });
      },
      `toggleReviewDisplay(${reviewId})`,
      false // Disable retry for mutations to avoid duplicates
    );
  },

  // Bulk update review display status
  bulkToggleReviews: async (
    reviewIds: string[],
    selectedForDisplay: boolean
  ): Promise<void> => {
    return apiCall(
      async () => {
        // TODO: Implement bulk endpoint on backend or use Promise.all
        await Promise.all(
          reviewIds.map(id => 
            api.patch(`/reviews/${id}/display`, { selectedForDisplay })
          )
        );
      },
      `bulkToggleReviews(${reviewIds.length} reviews)`,
      false // Disable retry for mutations
    );
  },
};

// Health check
export const healthApi = {
  check: async (): Promise<{ status: string; database: string }> => {
    return apiCall(
      async () => {
        const response = await api.get('/health');
        return response.data;
      },
      'healthCheck',
      false // Disable retry for health checks to get accurate status
    );
  },
};

export default api;
