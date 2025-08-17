import prisma from '../utils/database';
import { MockDataService } from './mockDataService';

export class DatabaseSeedService {
  /**
   * Seed the database with mock properties and reviews
   */
  public static async seedDatabase(): Promise<void> {
    try {
      console.log('🌱 Starting database seeding...');

      // Clear existing data (in development only)
      if (process.env.NODE_ENV === 'development') {
        console.log('🧹 Clearing existing data...');
        await prisma.reviewSelection.deleteMany({});
        await prisma.reviewCategory.deleteMany({});
        await prisma.review.deleteMany({});
        await prisma.property.deleteMany({});
      }

      // Seed properties first
      const mockProperties = MockDataService.getMockProperties();
      console.log(`🏠 Seeding ${mockProperties.length} properties...`);

      for (const property of mockProperties) {
        await prisma.property.create({
          data: {
            id: property.id,
            name: property.name,
            address: property.address,
            status: property.status,
          },
        });
      }

      // Get mock reviews and normalize them for database
      const mockReviewsResponse = MockDataService.getMockHostawayReviews();
      const mockReviews = mockReviewsResponse.result;
      console.log(`📝 Seeding ${mockReviews.length} reviews...`);

      // Create a mapping from listing names to property IDs
      const propertyNameToId = new Map<string, string>();
      mockProperties.forEach(prop => {
        propertyNameToId.set(prop.name, prop.id);
      });

      for (const mockReview of mockReviews) {
        // Find the property ID for this review
        const propertyId = propertyNameToId.get(mockReview.listingName);
        if (!propertyId) {
          console.warn(`❌ No property found for listing: ${mockReview.listingName}`);
          continue;
        }

        // Create the review
        const review = await prisma.review.create({
          data: {
            id: `review-${mockReview.id}`,
            propertyId: propertyId,
            type: mockReview.type,
            status: mockReview.status,
            rating: mockReview.rating,
            publicReview: mockReview.publicReview,
            guestName: mockReview.guestName,
            channel: 'hostaway',
            submittedAt: new Date(mockReview.submittedAt),
            hostawayId: mockReview.id,
          },
        });

        // Create review categories
        for (const category of mockReview.reviewCategory) {
          await prisma.reviewCategory.create({
            data: {
              reviewId: review.id,
              category: category.category,
              rating: category.rating,
            },
          });
        }

        // Create review selection (default to selected for display for high-rated reviews)
        await prisma.reviewSelection.create({
          data: {
            reviewId: review.id,
            selectedForDisplay: (mockReview.rating || 0) >= 4, // Auto-select 4+ star reviews
            selectedBy: 'system',
            selectedAt: new Date(),
          },
        });
      }

      console.log('✅ Database seeding completed successfully!');
      console.log(`📊 Seeded ${mockProperties.length} properties and ${mockReviews.length} reviews`);

    } catch (error) {
      console.error('❌ Database seeding failed:', error);
      throw error;
    }
  }

  /**
   * Test database connectivity and operations
   */
  public static async testDatabase(): Promise<void> {
    try {
      console.log('🔍 Testing database operations...');

      // Test basic connection
      await prisma.$connect();
      console.log('✅ Database connection successful');

      // Test property count
      const propertyCount = await prisma.property.count();
      console.log(`✅ Properties in database: ${propertyCount}`);

      // Test review count
      const reviewCount = await prisma.review.count();
      console.log(`✅ Reviews in database: ${reviewCount}`);

      // Test review categories count
      const categoryCount = await prisma.reviewCategory.count();
      console.log(`✅ Review categories in database: ${categoryCount}`);

      // Test review selections count
      const selectionCount = await prisma.reviewSelection.count();
      console.log(`✅ Review selections in database: ${selectionCount}`);

      // Test a complex query: get reviews with categories for a property
      const sampleProperty = await prisma.property.findFirst();
      if (sampleProperty) {
        const propertyReviews = await prisma.review.findMany({
          where: { propertyId: sampleProperty.id },
          include: {
            reviewCategories: true,
            reviewSelection: true,
          },
          take: 3,
        });
        console.log(`✅ Sample property "${sampleProperty.name}" has ${propertyReviews.length} reviews`);
      }

      console.log('✅ All database tests passed!');

    } catch (error) {
      console.error('❌ Database test failed:', error);
      throw error;
    }
  }

  /**
   * Get database statistics
   */
  public static async getDatabaseStats(): Promise<{
    properties: number;
    reviews: number;
    categories: number;
    selections: number;
    selectedForDisplay: number;
  }> {
    const [properties, reviews, categories, selections, selectedForDisplay] = await Promise.all([
      prisma.property.count(),
      prisma.review.count(),
      prisma.reviewCategory.count(),
      prisma.reviewSelection.count(),
      prisma.reviewSelection.count({ where: { selectedForDisplay: true } }),
    ]);

    return {
      properties,
      reviews,
      categories,
      selections,
      selectedForDisplay,
    };
  }
}
