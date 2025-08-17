// Test setup and configuration
import dotenv from 'dotenv';
import { PrismaClient } from '../src/generated/prisma';

// Load test environment variables
dotenv.config({ path: '.env.test' });

// Global test database instance
export const testDb = new PrismaClient({
  datasources: {
    db: {
      url: 'file:./test.db'
    }
  }
});

// Setup before all tests
beforeAll(async () => {
  // Apply database migrations for tests
  await testDb.$executeRaw`PRAGMA foreign_keys = ON`;
  
  // Clean database
  await cleanDatabase();
  
  // Seed with minimal test data
  await seedTestData();
});

// Cleanup after all tests
afterAll(async () => {
  await cleanDatabase();
  await testDb.$disconnect();
});

// Clean database helper
export const cleanDatabase = async () => {
  const tablenames = await testDb.$queryRaw<
    Array<{ name: string }>
  >`SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_prisma_%';`;

  for (const { name } of tablenames) {
    await testDb.$executeRawUnsafe(`DELETE FROM ${name};`);
  }
};

// Seed minimal test data
export const seedTestData = async () => {
  // Create test properties
  const testProperty = await testDb.property.create({
    data: {
      id: 'test-property-1',
      name: 'Test Property 1',
      address: '123 Test Street, London',
      status: 'active'
    }
  });

  // Create test reviews
  await testDb.review.createMany({
    data: [
      {
        id: 'test-review-1',
        propertyId: testProperty.id,
        guestName: 'John Doe',
        rating: 5,
        comment: 'Excellent property!',
        channel: 'airbnb',
        stayDate: new Date('2024-01-15'),
        submittedAt: new Date('2024-01-16'),
        selectedForDisplay: true
      },
      {
        id: 'test-review-2',
        propertyId: testProperty.id,
        guestName: 'Jane Smith',
        rating: 4,
        comment: 'Great location and service',
        channel: 'booking',
        stayDate: new Date('2024-02-01'),
        submittedAt: new Date('2024-02-02'),
        selectedForDisplay: false
      }
    ]
  });

  // Create test categories
  await testDb.reviewCategory.createMany({
    data: [
      {
        reviewId: 'test-review-1',
        category: 'cleanliness',
        rating: 5
      },
      {
        reviewId: 'test-review-1',
        category: 'location',
        rating: 5
      },
      {
        reviewId: 'test-review-2',
        category: 'cleanliness',
        rating: 4
      }
    ]
  });
};

// Test utilities
export const createTestProperty = async (overrides: any = {}) => {
  return await testDb.property.create({
    data: {
      id: `test-property-${Date.now()}`,
      name: 'Test Property',
      address: '123 Test St',
      status: 'active',
      ...overrides
    }
  });
};

export const createTestReview = async (propertyId: string, overrides: any = {}) => {
  return await testDb.review.create({
    data: {
      id: `test-review-${Date.now()}`,
      propertyId,
      guestName: 'Test Guest',
      rating: 5,
      comment: 'Test review',
      channel: 'airbnb',
      stayDate: new Date(),
      submittedAt: new Date(),
      selectedForDisplay: true,
      ...overrides
    }
  });
};
