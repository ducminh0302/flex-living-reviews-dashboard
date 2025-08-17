import request from 'supertest';
import express from 'express';
import cors from 'cors';
import propertyRoutes from '../../../src/routes/properties';
import { testDb, cleanDatabase, createTestProperty } from '../../setup';

// Create test app
const app = express();
app.use(cors());
app.use(express.json());
app.use('/api/properties', propertyRoutes);

describe('Property Controller', () => {
  beforeEach(async () => {
    await cleanDatabase();
  });

  describe('GET /api/properties', () => {
    it('should return empty array when no properties exist', async () => {
      const response = await request(app)
        .get('/api/properties')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'success');
      expect(response.body).toHaveProperty('result');
      expect(Array.isArray(response.body.result)).toBe(true);
      expect(response.body.result).toHaveLength(0);
    });

    it('should return properties with review statistics', async () => {
      // Create test property with reviews
      const property = await createTestProperty();
      
      await testDb.review.create({
        data: {
          id: 'test-review-1',
          propertyId: property.id,
          guestName: 'John Doe',
          rating: 5,
          comment: 'Great place!',
          channel: 'airbnb',
          stayDate: new Date(),
          submittedAt: new Date(),
          selectedForDisplay: true
        }
      });

      const response = await request(app)
        .get('/api/properties')
        .expect(200);

      expect(response.body.result).toHaveLength(1);
      expect(response.body.result[0]).toHaveProperty('id', property.id);
      expect(response.body.result[0]).toHaveProperty('name', property.name);
      expect(response.body.result[0]).toHaveProperty('reviewStats');
      expect(response.body.result[0].reviewStats).toHaveProperty('totalReviews', 1);
      expect(response.body.result[0].reviewStats).toHaveProperty('selectedReviews', 1);
      expect(response.body.result[0].reviewStats).toHaveProperty('averageRating', 5);
    });

    it('should handle database errors gracefully', async () => {
      // Close database connection to simulate error
      await testDb.$disconnect();

      const response = await request(app)
        .get('/api/properties')
        .expect(500);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('message');
      
      // Reconnect for cleanup
      await testDb.$connect();
    });
  });

  describe('GET /api/properties/:id', () => {
    it('should return property with detailed statistics', async () => {
      const property = await createTestProperty();
      
      // Add multiple reviews
      await testDb.review.createMany({
        data: [
          {
            id: 'review-1',
            propertyId: property.id,
            guestName: 'User 1',
            rating: 5,
            comment: 'Excellent',
            channel: 'airbnb',
            stayDate: new Date(),
            submittedAt: new Date(),
            selectedForDisplay: true
          },
          {
            id: 'review-2',
            propertyId: property.id,
            guestName: 'User 2',
            rating: 4,
            comment: 'Good',
            channel: 'booking',
            stayDate: new Date(),
            submittedAt: new Date(),
            selectedForDisplay: true
          }
        ]
      });

      const response = await request(app)
        .get(`/api/properties/${property.id}`)
        .expect(200);

      expect(response.body.result).toHaveProperty('id', property.id);
      expect(response.body.result.reviewStats.totalReviews).toBe(2);
      expect(response.body.result.reviewStats.averageRating).toBe(4.5);
    });

    it('should return 404 for non-existent property', async () => {
      const response = await request(app)
        .get('/api/properties/non-existent')
        .expect(404);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error.message).toContain('not found');
    });

    it('should validate property ID format', async () => {
      const response = await request(app)
        .get('/api/properties/')
        .expect(404); // Route not found

      expect(response.body).toHaveProperty('error');
    });
  });
});
