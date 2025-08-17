import request from 'supertest';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import reviewRoutes from '../../src/routes/reviews';
import propertyRoutes from '../../src/routes/properties';
import googlePlacesRoutes from '../../src/routes/googlePlaces';
import { testDb, cleanDatabase, createTestProperty, createTestReview } from '../setup';

// Create test app with same middleware as main app
const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Apply rate limiting (with relaxed limits for testing)
const limiter = rateLimit({
  windowMs: 1000, // 1 second
  max: 100, // Much higher limit for tests
  message: 'Too many requests from this IP, please try again later.'
});
app.use('/api/', limiter);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'OK', environment: 'test', database: 'connected' });
});

// Use routes
app.use('/api/reviews', reviewRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/google-places', googlePlacesRoutes);

// Error handling
app.use((err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  res.status(err.status || 500).json({
    error: {
      message: err.message || 'Internal Server Error',
      status: err.status || 500
    }
  });
});

app.use((_req, res) => {
  res.status(404).json({ error: { message: 'Route not found' } });
});

describe('API Integration Tests', () => {
  let testProperty: any;
  let testReview: any;

  beforeEach(async () => {
    await cleanDatabase();
    testProperty = await createTestProperty();
    testReview = await createTestReview(testProperty.id);
  });

  describe('Health Check', () => {
    it('should return healthy status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toEqual({
        status: 'OK',
        environment: 'test',
        database: 'connected'
      });
    });
  });

  describe('Properties API Flow', () => {
    it('should complete full property management flow', async () => {
      // 1. Get all properties
      const propertiesResponse = await request(app)
        .get('/api/properties')
        .expect(200);

      expect(propertiesResponse.body.result).toHaveLength(1);
      const property = propertiesResponse.body.result[0];

      // 2. Get specific property details
      const propertyResponse = await request(app)
        .get(`/api/properties/${property.id}`)
        .expect(200);

      expect(propertyResponse.body.result.id).toBe(property.id);
      expect(propertyResponse.body.result.reviewStats.totalReviews).toBe(1);

      // 3. Verify property has expected structure
      expect(propertyResponse.body.result).toHaveProperty('name');
      expect(propertyResponse.body.result).toHaveProperty('address');
      expect(propertyResponse.body.result).toHaveProperty('reviewStats');
      expect(propertyResponse.body.result.reviewStats).toHaveProperty('averageRating');
      expect(propertyResponse.body.result.reviewStats).toHaveProperty('categoryAverages');
    });
  });

  describe('Reviews API Flow', () => {
    it('should complete full review management flow', async () => {
      // 1. Get Hostaway reviews
      const hostawayResponse = await request(app)
        .get('/api/reviews/hostaway')
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(hostawayResponse.body.result).toHaveLength(1);

      // 2. Get property-specific reviews
      const propertyReviewsResponse = await request(app)
        .get(`/api/reviews/${testProperty.id}`)
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(propertyReviewsResponse.body.result.reviews).toHaveLength(1);
      expect(propertyReviewsResponse.body.result.statistics).toBeDefined();

      // 3. Toggle review display status
      const toggleResponse = await request(app)
        .patch(`/api/reviews/${testReview.id}/display`)
        .send({ selectedForDisplay: false })
        .expect(200);

      expect(toggleResponse.body.status).toBe('success');

      // 4. Verify review status changed
      const updatedReviewsResponse = await request(app)
        .get(`/api/reviews/${testProperty.id}`)
        .expect(200);

      const updatedReview = updatedReviewsResponse.body.result.reviews[0];
      expect(updatedReview.selectedForDisplay).toBe(false);

      // 5. Get public reviews (should be empty now)
      const publicResponse = await request(app)
        .get(`/api/reviews/public/${testProperty.id}`)
        .expect(200);

      expect(publicResponse.body.result.reviews).toHaveLength(0);
    });

    it('should handle pagination correctly', async () => {
      // Create multiple reviews for pagination testing
      for (let i = 0; i < 25; i++) {
        await createTestReview(testProperty.id, {
          guestName: `Test Guest ${i}`,
          rating: Math.floor(Math.random() * 5) + 1
        });
      }

      // Test first page
      const page1Response = await request(app)
        .get('/api/reviews/hostaway')
        .query({ page: 1, limit: 10 })
        .expect(200);

      expect(page1Response.body.result).toHaveLength(10);
      expect(page1Response.body.pagination.page).toBe(1);
      expect(page1Response.body.pagination.totalPages).toBeGreaterThan(1);

      // Test second page
      const page2Response = await request(app)
        .get('/api/reviews/hostaway')
        .query({ page: 2, limit: 10 })
        .expect(200);

      expect(page2Response.body.result).toHaveLength(10);
      expect(page2Response.body.pagination.page).toBe(2);

      // Verify different results
      const page1Ids = page1Response.body.result.map((r: any) => r.id);
      const page2Ids = page2Response.body.result.map((r: any) => r.id);
      expect(page1Ids).not.toEqual(page2Ids);
    });
  });

  describe('Google Places API Integration', () => {
    beforeEach(() => {
      // Set test API key
      process.env.GOOGLE_PLACES_API_KEY = 'test-key-for-integration';
    });

    it('should return API information', async () => {
      const response = await request(app)
        .get('/api/google-places/info')
        .expect(200);

      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('limitations');
      expect(response.body.data).toHaveProperty('costs');
      expect(response.body.data).toHaveProperty('recommendations');
    });

    it('should handle test connection without API key', async () => {
      delete process.env.GOOGLE_PLACES_API_KEY;

      const response = await request(app)
        .get('/api/google-places/test')
        .expect(400);

      expect(response.body.success).toBe(false);
      expect(response.body.message).toContain('not configured');
    });
  });

  describe('Rate Limiting', () => {
    it('should apply rate limiting to API routes', async () => {
      // Make requests rapidly to trigger rate limiting
      const requests = Array(101).fill(null).map(() => 
        request(app).get('/api/properties')
      );

      const responses = await Promise.allSettled(requests);
      
      // Some requests should be rate limited
      const rateLimited = responses.some(result => 
        result.status === 'fulfilled' && 
        result.value.status === 429
      );

      expect(rateLimited).toBe(true);
    }, 10000); // Increase timeout for this test
  });

  describe('Error Handling', () => {
    it('should handle non-existent routes', async () => {
      const response = await request(app)
        .get('/api/non-existent')
        .expect(404);

      expect(response.body.error.message).toBe('Route not found');
    });

    it('should validate request data', async () => {
      const response = await request(app)
        .patch(`/api/reviews/${testReview.id}/display`)
        .send({ invalid: 'data' })
        .expect(400);

      expect(response.body.error).toBeDefined();
    });

    it('should handle malformed JSON', async () => {
      const response = await request(app)
        .patch(`/api/reviews/${testReview.id}/display`)
        .set('Content-Type', 'application/json')
        .send('{"invalid": json}')
        .expect(400);

      expect(response.body.error).toBeDefined();
    });
  });
});
