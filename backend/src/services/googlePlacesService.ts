import { Client } from '@googlemaps/google-maps-services-js';

export interface GoogleReview {
  author_name: string;
  author_url?: string;
  language?: string;
  profile_photo_url?: string;
  rating: number;
  relative_time_description: string;
  text: string;
  time: number;
}

export interface GooglePlace {
  place_id: string;
  name: string;
  formatted_address: string;
  rating?: number;
  user_ratings_total?: number;
  reviews?: GoogleReview[];
}

export interface PropertyPlaceMapping {
  propertyId: string;
  propertyName: string;
  propertyAddress: string;
  placeId: string | null;
  lastUpdated: Date;
}

export class GooglePlacesService {
  private client: Client;
  private apiKey: string;

  constructor() {
    this.apiKey = process.env.GOOGLE_PLACES_API_KEY || '';
    this.client = new Client({});
  }

  /**
   * Test API authentication and connection
   */
  async testConnection(): Promise<{
    success: boolean;
    message: string;
    rateLimit?: {
      remaining: number;
      resetTime: Date;
    };
  }> {
    try {
      if (!this.apiKey) {
        return {
          success: false,
          message: 'Google Places API key not configured'
        };
      }

      // Test with a simple place search
      await this.client.textSearch({
        params: {
          query: 'Shoreditch London',
          key: this.apiKey,
        },
      });

      return {
        success: true,
        message: 'Google Places API connection successful',
        rateLimit: {
          remaining: 999, // Google doesn't provide this in headers, placeholder
          resetTime: new Date(Date.now() + 86400000) // 24 hours from now
        }
      };
    } catch (error: any) {
      console.error('Google Places API test failed:', error);
      
      if (error.response?.status === 403) {
        return {
          success: false,
          message: 'API key invalid or insufficient permissions'
        };
      }
      
      if (error.response?.status === 429) {
        return {
          success: false,
          message: 'Rate limit exceeded'
        };
      }

      return {
        success: false,
        message: `API connection failed: ${error.message}`
      };
    }
  }

  /**
   * Search for a place by address or name
   */
  async searchPlace(query: string): Promise<GooglePlace[]> {
    try {
      const response = await this.client.textSearch({
        params: {
          query,
          key: this.apiKey,
        },
      });

      return response.data.results.map((place: any) => ({
        place_id: place.place_id || '',
        name: place.name || '',
        formatted_address: place.formatted_address || '',
        rating: place.rating,
        user_ratings_total: place.user_ratings_total
      }));
    } catch (error: any) {
      console.error('Place search failed:', error);
      throw new Error(`Place search failed: ${error.message}`);
    }
  }

  /**
   * Get detailed place information including reviews
   */
  async getPlaceDetails(placeId: string): Promise<GooglePlace | null> {
    try {
      const response = await this.client.placeDetails({
        params: {
          place_id: placeId,
          key: this.apiKey,
          fields: ['place_id', 'name', 'formatted_address', 'rating', 'user_ratings_total', 'reviews']
        },
      });

      const place = response.data.result;
      if (!place) {
        return null;
      }

      return {
        place_id: place.place_id || '',
        name: place.name || '',
        formatted_address: place.formatted_address || '',
        rating: place.rating,
        user_ratings_total: place.user_ratings_total,
        reviews: place.reviews?.map((review: any) => ({
          author_name: review.author_name || 'Anonymous',
          author_url: review.author_url,
          language: review.language,
          profile_photo_url: review.profile_photo_url,
          rating: review.rating || 0,
          relative_time_description: review.relative_time_description || '',
          text: review.text || '',
          time: review.time || 0
        }))
      };
    } catch (error: any) {
      console.error('Place details fetch failed:', error);
      throw new Error(`Place details fetch failed: ${error.message}`);
    }
  }

  /**
   * Map properties to Google Place IDs
   */
  async mapPropertiesToPlaces(properties: Array<{
    id: string;
    name: string;
    address: string | null;
  }>): Promise<PropertyPlaceMapping[]> {
    const mappings: PropertyPlaceMapping[] = [];

    for (const property of properties) {
      try {
        // Create search query combining name and address
        const searchQuery = property.address 
          ? `${property.name} ${property.address}`
          : property.name;

        console.log(`Searching for: ${searchQuery}`);
        
        const places = await this.searchPlace(searchQuery);
        const bestMatch = places.length > 0 ? places[0] : null;

        mappings.push({
          propertyId: property.id,
          propertyName: property.name,
          propertyAddress: property.address || '',
          placeId: bestMatch?.place_id || null,
          lastUpdated: new Date()
        });

        // Add delay to respect rate limits
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        console.error(`Failed to map property ${property.name}:`, error);
        mappings.push({
          propertyId: property.id,
          propertyName: property.name,
          propertyAddress: property.address || '',
          placeId: null,
          lastUpdated: new Date()
        });
      }
    }

    return mappings;
  }

  /**
   * Fetch reviews for a place
   */
  async fetchReviewsForPlace(placeId: string): Promise<GoogleReview[]> {
    try {
      const place = await this.getPlaceDetails(placeId);
      return place?.reviews || [];
    } catch (error) {
      console.error(`Failed to fetch reviews for place ${placeId}:`, error);
      return [];
    }
  }

  /**
   * Get API usage information and limitations
   */
  getApiInfo(): {
    limitations: string[];
    costs: string[];
    recommendations: string[];
  } {
    return {
      limitations: [
        'Google Places API returns maximum 5 reviews per place',
        'Reviews are limited to the most helpful ones selected by Google',
        'No access to full review history or complete review data',
        'Rate limits apply: 1000 requests per day for free tier',
        'Some place details may require additional API calls'
      ],
      costs: [
        'Text Search: $32 per 1000 requests',
        'Place Details: $17 per 1000 requests',
        'Free tier: $200 credit monthly (approximately 6,250 Text Search requests)',
        'Consider caching results to minimize API calls'
      ],
      recommendations: [
        'Cache Place IDs to avoid repeated searches',
        'Implement intelligent retry logic for rate limiting',
        'Consider supplementing with web scraping for complete review data',
        'Use batch processing for property mapping',
        'Monitor API usage and costs regularly'
      ]
    };
  }
}
