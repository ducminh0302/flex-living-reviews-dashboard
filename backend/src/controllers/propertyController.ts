import { Request, Response } from 'express';
import prisma from '../utils/database';

export class PropertyController {
  /**
   * GET /api/properties - List all properties with review statistics
   */
  public static async getProperties(_req: Request, res: Response): Promise<void> {
    try {
      const properties = await prisma.property.findMany({
        where: {
          status: 'active',
        },
        include: {
          reviews: {
            include: {
              reviewCategories: true,
              reviewSelection: true,
            },
          },
        },
        orderBy: {
          name: 'asc',
        },
      });

      // Calculate statistics for each property
      const propertiesWithStats = properties.map(property => {
        const reviews = property.reviews;
        const totalReviews = reviews.length;
        const selectedReviews = reviews.filter(r => r.reviewSelection?.selectedForDisplay).length;
        
        let averageRating = 0;
        let categoryAverages: { [key: string]: number } = {};
        let categoryCount: { [key: string]: number } = {};

        if (totalReviews > 0) {
          // Calculate overall average
          const totalRating = reviews.reduce((acc, review) => acc + (review.rating || 0), 0);
          averageRating = totalRating / totalReviews;

          // Calculate category averages
          reviews.forEach(review => {
            review.reviewCategories.forEach(cat => {
              if (!categoryAverages[cat.category]) {
                categoryAverages[cat.category] = 0;
                categoryCount[cat.category] = 0;
              }
              categoryAverages[cat.category] += cat.rating;
              categoryCount[cat.category]++;
            });
          });

          Object.keys(categoryAverages).forEach(category => {
            categoryAverages[category] = categoryAverages[category] / categoryCount[category];
          });
        }

        return {
          id: property.id,
          name: property.name,
          address: property.address,
          status: property.status,
          createdAt: property.createdAt,
          updatedAt: property.updatedAt,
          reviewStats: {
            totalReviews,
            selectedReviews,
            averageRating: Math.round(averageRating * 10) / 10,
            categoryAverages: Object.keys(categoryAverages).map(category => ({
              category,
              average: Math.round(categoryAverages[category] * 10) / 10,
            })),
          },
        };
      });

      res.json({
        status: 'success',
        result: propertiesWithStats,
      });

    } catch (error) {
      console.error('Error fetching properties:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch properties',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * GET /api/properties/:id - Get specific property with detailed review statistics
   */
  public static async getProperty(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;

      const property = await prisma.property.findUnique({
        where: { id },
        include: {
          reviews: {
            include: {
              reviewCategories: true,
              reviewSelection: true,
            },
            orderBy: {
              submittedAt: 'desc',
            },
          },
        },
      });

      if (!property) {
        res.status(404).json({
          status: 'error',
          message: 'Property not found',
        });
        return;
      }

      const reviews = property.reviews;
      const totalReviews = reviews.length;
      const selectedReviews = reviews.filter(r => r.reviewSelection?.selectedForDisplay).length;
      
      let averageRating = 0;
      let categoryAverages: { [key: string]: number } = {};
      let categoryCount: { [key: string]: number } = {};
      let ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

      if (totalReviews > 0) {
        // Calculate overall average and rating distribution
        reviews.forEach(review => {
          if (review.rating) {
            averageRating += review.rating;
            const ratingKey = Math.floor(review.rating) as keyof typeof ratingDistribution;
            if (ratingKey >= 1 && ratingKey <= 5) {
              ratingDistribution[ratingKey]++;
            }
          }
        });
        averageRating = averageRating / totalReviews;

        // Calculate category averages
        reviews.forEach(review => {
          review.reviewCategories.forEach(cat => {
            if (!categoryAverages[cat.category]) {
              categoryAverages[cat.category] = 0;
              categoryCount[cat.category] = 0;
            }
            categoryAverages[cat.category] += cat.rating;
            categoryCount[cat.category]++;
          });
        });

        Object.keys(categoryAverages).forEach(category => {
          categoryAverages[category] = categoryAverages[category] / categoryCount[category];
        });
      }

      res.json({
        status: 'success',
        result: {
          id: property.id,
          name: property.name,
          address: property.address,
          status: property.status,
          createdAt: property.createdAt,
          updatedAt: property.updatedAt,
          reviewStats: {
            totalReviews,
            selectedReviews,
            averageRating: Math.round(averageRating * 10) / 10,
            ratingDistribution,
            categoryAverages: Object.keys(categoryAverages).map(category => ({
              category,
              average: Math.round(categoryAverages[category] * 10) / 10,
              count: categoryCount[category],
            })),
          },
          recentReviews: reviews.slice(0, 5).map(review => ({
            id: review.id,
            rating: review.rating,
            publicReview: review.publicReview.substring(0, 100) + (review.publicReview.length > 100 ? '...' : ''),
            guestName: review.guestName,
            submittedAt: review.submittedAt,
            selectedForDisplay: review.reviewSelection?.selectedForDisplay || false,
          })),
        },
      });

    } catch (error) {
      console.error('Error fetching property:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch property',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}
