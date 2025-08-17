import { GooglePlacesService } from '../../../src/services/googlePlacesService';

// Mock the Google Maps client
jest.mock('@googlemaps/google-maps-services-js');

describe('GooglePlacesService', () => {
  let service: GooglePlacesService;
  let mockClient: any;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();
    
    // Create service instance
    service = new GooglePlacesService();
    
    // Get the mocked client
    const { Client } = require('@googlemaps/google-maps-services-js');
    mockClient = {
      textSearch: jest.fn(),
      placeDetails: jest.fn()
    };
    Client.mockImplementation(() => mockClient);
  });

  describe('testConnection', () => {
    it('should return success when API key is valid', async () => {
      // Mock successful API response
      mockClient.textSearch.mockResolvedValue({
        data: { results: [] }
      });

      // Override the API key check
      process.env.GOOGLE_PLACES_API_KEY = 'test-api-key';

      const result = await service.testConnection();

      expect(result.success).toBe(true);
      expect(result.message).toContain('successful');
      expect(mockClient.textSearch).toHaveBeenCalledWith({
        params: {
          query: 'Shoreditch London',
          key: 'test-api-key'
        }
      });
    });

    it('should return error when API key is missing', async () => {
      // Clear API key
      delete process.env.GOOGLE_PLACES_API_KEY;

      const result = await service.testConnection();

      expect(result.success).toBe(false);
      expect(result.message).toContain('not configured');
      expect(mockClient.textSearch).not.toHaveBeenCalled();
    });

    it('should handle API errors gracefully', async () => {
      process.env.GOOGLE_PLACES_API_KEY = 'test-api-key';
      
      // Mock API error
      mockClient.textSearch.mockRejectedValue({
        response: { status: 403 },
        message: 'Invalid API key'
      });

      const result = await service.testConnection();

      expect(result.success).toBe(false);
      expect(result.message).toContain('API key invalid');
    });

    it('should handle rate limiting errors', async () => {
      process.env.GOOGLE_PLACES_API_KEY = 'test-api-key';
      
      mockClient.textSearch.mockRejectedValue({
        response: { status: 429 },
        message: 'Rate limit exceeded'
      });

      const result = await service.testConnection();

      expect(result.success).toBe(false);
      expect(result.message).toContain('Rate limit exceeded');
    });
  });

  describe('searchPlace', () => {
    beforeEach(() => {
      process.env.GOOGLE_PLACES_API_KEY = 'test-api-key';
    });

    it('should return formatted place results', async () => {
      const mockApiResponse = {
        data: {
          results: [
            {
              place_id: 'place123',
              name: 'Test Hotel',
              formatted_address: '123 Test St, London, UK',
              rating: 4.5,
              user_ratings_total: 100
            }
          ]
        }
      };

      mockClient.textSearch.mockResolvedValue(mockApiResponse);

      const results = await service.searchPlace('Test Hotel London');

      expect(results).toHaveLength(1);
      expect(results[0]).toEqual({
        place_id: 'place123',
        name: 'Test Hotel',
        formatted_address: '123 Test St, London, UK',
        rating: 4.5,
        user_ratings_total: 100
      });

      expect(mockClient.textSearch).toHaveBeenCalledWith({
        params: {
          query: 'Test Hotel London',
          key: 'test-api-key'
        }
      });
    });

    it('should handle empty results', async () => {
      mockClient.textSearch.mockResolvedValue({
        data: { results: [] }
      });

      const results = await service.searchPlace('Non-existent Place');

      expect(results).toHaveLength(0);
    });

    it('should throw error on API failure', async () => {
      mockClient.textSearch.mockRejectedValue(new Error('Network error'));

      await expect(service.searchPlace('Test')).rejects.toThrow('Place search failed: Network error');
    });
  });

  describe('mapPropertiesToPlaces', () => {
    beforeEach(() => {
      process.env.GOOGLE_PLACES_API_KEY = 'test-api-key';
    });

    it('should map properties to place IDs successfully', async () => {
      const properties = [
        {
          id: 'prop1',
          name: 'Hotel A',
          address: '123 Main St, London'
        },
        {
          id: 'prop2',
          name: 'Hotel B',
          address: null
        }
      ];

      // Mock API responses
      mockClient.textSearch
        .mockResolvedValueOnce({
          data: {
            results: [{ place_id: 'place123', name: 'Hotel A' }]
          }
        })
        .mockResolvedValueOnce({
          data: {
            results: [{ place_id: 'place456', name: 'Hotel B' }]
          }
        });

      const mappings = await service.mapPropertiesToPlaces(properties);

      expect(mappings).toHaveLength(2);
      expect(mappings[0]).toMatchObject({
        propertyId: 'prop1',
        propertyName: 'Hotel A',
        placeId: 'place123'
      });
      expect(mappings[1]).toMatchObject({
        propertyId: 'prop2',
        propertyName: 'Hotel B',
        placeId: 'place456'
      });
    });

    it('should handle failed mappings gracefully', async () => {
      const properties = [
        {
          id: 'prop1',
          name: 'Non-existent Hotel',
          address: 'Nowhere'
        }
      ];

      // Mock empty results
      mockClient.textSearch.mockResolvedValue({
        data: { results: [] }
      });

      const mappings = await service.mapPropertiesToPlaces(properties);

      expect(mappings).toHaveLength(1);
      expect(mappings[0].placeId).toBeNull();
    });
  });

  describe('getApiInfo', () => {
    it('should return comprehensive API information', () => {
      const info = service.getApiInfo();

      expect(info).toHaveProperty('limitations');
      expect(info).toHaveProperty('costs');
      expect(info).toHaveProperty('recommendations');
      
      expect(info.limitations).toContain('maximum 5 reviews per place');
      expect(info.costs).toContain('$32 per 1000 requests');
      expect(info.recommendations).toContain('Cache Place IDs');
    });
  });
});
