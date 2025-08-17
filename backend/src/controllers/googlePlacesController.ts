import { Request, Response } from 'express';
import { GooglePlacesService } from '../services/googlePlacesService';
import prisma from '../utils/database';

const googlePlacesService = new GooglePlacesService();

/**
 * Test Google Places API connection
 */
export const testGooglePlacesConnection = async (_req: Request, res: Response) => {
  try {
    const result = await googlePlacesService.testConnection();
    
    if (result.success) {
      res.json({
        success: true,
        message: result.message,
        rateLimit: result.rateLimit,
        timestamp: new Date().toISOString()
      });
    } else {
      res.status(400).json({
        success: false,
        message: result.message,
        timestamp: new Date().toISOString()
      });
    }
  } catch (error: any) {
    console.error('Google Places connection test failed:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during connection test',
      error: error.message
    });
  }
};

/**
 * Map all properties to Google Place IDs
 */
export const mapPropertiesToGooglePlaces = async (_req: Request, res: Response) => {
  try {
    // Fetch all properties from database
    const properties = await prisma.property.findMany({
      select: {
        id: true,
        name: true,
        address: true
      }
    });

    if (properties.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No properties found in database'
      });
    }

    console.log(`Mapping ${properties.length} properties to Google Places...`);
    
    const mappings = await googlePlacesService.mapPropertiesToPlaces(properties);
    
    const successfulMappings = mappings.filter(m => m.placeId !== null);
    const failedMappings = mappings.filter(m => m.placeId === null);

    return res.json({
      success: true,
      message: `Mapped ${successfulMappings.length} of ${properties.length} properties`,
      data: {
        total: properties.length,
        successful: successfulMappings.length,
        failed: failedMappings.length,
        mappings: mappings,
        summary: {
          successfulMappings: successfulMappings.map(m => ({
            propertyName: m.propertyName,
            placeId: m.placeId
          })),
          failedMappings: failedMappings.map(m => m.propertyName)
        }
      }
    });
  } catch (error: any) {
    console.error('Property mapping failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to map properties to Google Places',
      error: error.message
    });
  }
};

/**
 * Search for a specific place
 */
export const searchGooglePlace = async (req: Request, res: Response) => {
  try {
    const { query } = req.query;
    
    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Query parameter is required'
      });
    }

    const places = await googlePlacesService.searchPlace(query);
    
    return res.json({
      success: true,
      message: `Found ${places.length} places for query: ${query}`,
      data: places
    });
  } catch (error: any) {
    console.error('Place search failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Place search failed',
      error: error.message
    });
  }
};

/**
 * Get Google reviews for a specific place
 */
export const getGoogleReviews = async (req: Request, res: Response) => {
  try {
    const { placeId } = req.params;
    
    if (!placeId) {
      return res.status(400).json({
        success: false,
        message: 'Place ID is required'
      });
    }

    const place = await googlePlacesService.getPlaceDetails(placeId);
    
    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Place not found'
      });
    }

    return res.json({
      success: true,
      message: `Found ${place.reviews?.length || 0} reviews for place`,
      data: {
        place: {
          name: place.name,
          address: place.formatted_address,
          rating: place.rating,
          totalReviews: place.user_ratings_total
        },
        reviews: place.reviews || []
      }
    });
  } catch (error: any) {
    console.error('Google reviews fetch failed:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to fetch Google reviews',
      error: error.message
    });
  }
};

/**
 * Get API information and limitations
 */
export const getGooglePlacesApiInfo = async (_req: Request, res: Response) => {
  try {
    const apiInfo = googlePlacesService.getApiInfo();
    
    res.json({
      success: true,
      message: 'Google Places API information',
      data: apiInfo
    });
  } catch (error: any) {
    console.error('Failed to get API info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get API information',
      error: error.message
    });
  }
};
