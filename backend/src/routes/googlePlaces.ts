import { Router } from 'express';
import {
  testGooglePlacesConnection,
  mapPropertiesToGooglePlaces,
  searchGooglePlace,
  getGoogleReviews,
  getGooglePlacesApiInfo
} from '../controllers/googlePlacesController';

const router = Router();

/**
 * @route GET /api/google-places/test
 * @desc Test Google Places API connection and authentication
 * @access Public (for testing purposes)
 */
router.get('/test', testGooglePlacesConnection);

/**
 * @route GET /api/google-places/info
 * @desc Get API limitations, costs, and recommendations
 * @access Public
 */
router.get('/info', getGooglePlacesApiInfo);

/**
 * @route POST /api/google-places/map-properties
 * @desc Map all properties in database to Google Place IDs
 * @access Public (should be protected in production)
 */
router.post('/map-properties', mapPropertiesToGooglePlaces);

/**
 * @route GET /api/google-places/search
 * @desc Search for places by query
 * @query query - Search query string
 * @access Public
 */
router.get('/search', searchGooglePlace);

/**
 * @route GET /api/google-places/reviews/:placeId
 * @desc Get Google reviews for a specific place
 * @param placeId - Google Place ID
 * @access Public
 */
router.get('/reviews/:placeId', getGoogleReviews);

export default router;
