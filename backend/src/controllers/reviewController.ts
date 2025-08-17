import { Request, Response } from 'express';
import prisma from '../utils/database';

export interface HostawayReviewsQuery {
  page?: string;
  limit?: string;
  propertyId?: string;
}

export interface ReviewDisplayUpdate {
  selectedForDisplay: boolean;
}

export class ReviewController {
  /**
   * GET /api/reviews/hostaway - Fetch and normalize reviews from Hostaway (mock)
   * This endpoint simulates fetching reviews from Hostaway API
   */
  public static async getHostawayReviews(req: Request<{}, {}, {}, HostawayReviewsQuery>, res: Response): Promise<void> {
    try {
      const { page = '1', limit = '10', propertyId } = req.query;
      const pageNum = parseInt(page, 10);
      const limitNum = parseInt(limit, 10);
      const offset = (pageNum - 1) * limitNum;

      // Build where clause for filtering
      const whereClause: any = {};
      if (propertyId) {
        whereClause.propertyId = propertyId;
      }

      // Get reviews from database (normalized from Hostaway format)
      const [reviews, totalCount] = await Promise.all([
        prisma.review.findMany({
          where: whereClause,
          include: {
            property: {
              select: {
                id: true,
                name: true,
                address: true,
              },
            },
            reviewCategories: true,
            reviewSelection: true,
          },
          orderBy: { submittedAt: 'desc' },
          skip: offset,
          take: limitNum,
        }),
        prisma.review.count({ where: whereClause }),
      ]);

      // Transform to Hostaway-like format for compatibility
      const hostawayFormattedReviews = reviews.map(review => ({
        id: review.hostawayId || parseInt(review.id.replace('review-', '')),
        type: review.type,
        status: review.status,
        rating: review.rating,
        publicReview: review.publicReview,
        reviewCategory: review.reviewCategories.map(cat => ({
          category: cat.category,
          rating: cat.rating,
        })),
        submittedAt: review.submittedAt.toISOString().slice(0, 19).replace('T', ' '),
        guestName: review.guestName,
        listingName: review.property.name,
        // Additional normalized fields
        propertyId: review.propertyId,
        propertyAddress: review.property.address,
        channel: review.channel,
        selectedForDisplay: review.reviewSelection?.selectedForDisplay || false,
        reviewId: review.id,
      }));

      res.json({
        status: 'success',
        result: hostawayFormattedReviews,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limitNum),
        },
      });

    } catch (error) {
      console.error('Error fetching Hostaway reviews:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch reviews',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * GET /api/reviews/:propertyId - Get all reviews for a specific property
   */
  public static async getPropertyReviews(req: Request, res: Response): Promise<void> {
    try {
      const { propertyId } = req.params;
      const { page = '1', limit = '20' } = req.query;
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const offset = (pageNum - 1) * limitNum;

      const [reviews, totalCount] = await Promise.all([
        prisma.review.findMany({
          where: { propertyId },
          include: {
            reviewCategories: true,
            reviewSelection: true,
          },
          orderBy: { submittedAt: 'desc' },
          skip: offset,
          take: limitNum,
        }),
        prisma.review.count({ where: { propertyId } }),
      ]);

      if (reviews.length === 0) {
        res.status(404).json({
          status: 'error',
          message: 'No reviews found for this property',
        });
        return;
      }

      // Calculate average ratings
      const overallAverage = reviews.reduce((acc, review) => acc + (review.rating || 0), 0) / reviews.length;
      
      // Calculate category averages
      const categoryAverages: { [key: string]: number } = {};
      const categoryCount: { [key: string]: number } = {};
      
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

      res.json({
        status: 'success',
        result: {
          reviews: reviews.map(review => ({
            id: review.id,
            rating: review.rating,
            publicReview: review.publicReview,
            guestName: review.guestName,
            submittedAt: review.submittedAt,
            type: review.type,
            channel: review.channel,
            categories: review.reviewCategories,
            selectedForDisplay: review.reviewSelection?.selectedForDisplay || false,
          })),
          statistics: {
            totalReviews: totalCount,
            averageRating: Math.round(overallAverage * 10) / 10,
            categoryAverages,
          },
        },
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limitNum),
        },
      });

    } catch (error) {
      console.error('Error fetching property reviews:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch property reviews',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * PATCH /api/reviews/:id/display - Toggle review display status
   */
  public static async toggleReviewDisplay(req: Request, res: Response): Promise<void> {
    try {
      const { id } = req.params;
      const { selectedForDisplay }: ReviewDisplayUpdate = req.body;

      if (typeof selectedForDisplay !== 'boolean') {
        res.status(400).json({
          status: 'error',
          message: 'selectedForDisplay must be a boolean value',
        });
        return;
      }

      // Check if review exists
      const review = await prisma.review.findUnique({
        where: { id },
        include: { reviewSelection: true },
      });

      if (!review) {
        res.status(404).json({
          status: 'error',
          message: 'Review not found',
        });
        return;
      }

      // Update or create review selection
      const updatedSelection = await prisma.reviewSelection.upsert({
        where: { reviewId: id },
        update: {
          selectedForDisplay,
          selectedBy: 'manager', // TODO: Get from JWT token
          selectedAt: new Date(),
        },
        create: {
          reviewId: id,
          selectedForDisplay,
          selectedBy: 'manager', // TODO: Get from JWT token
          selectedAt: new Date(),
        },
      });

      res.json({
        status: 'success',
        result: {
          reviewId: id,
          selectedForDisplay: updatedSelection.selectedForDisplay,
          selectedBy: updatedSelection.selectedBy,
          selectedAt: updatedSelection.selectedAt,
        },
      });

    } catch (error) {
      console.error('Error updating review display status:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to update review display status',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }

  /**
   * GET /api/reviews/public/:propertyId - Get approved reviews for public display
   */
  public static async getPublicReviews(req: Request, res: Response): Promise<void> {
    try {
      const { propertyId } = req.params;
      const { page = '1', limit = '10' } = req.query;
      const pageNum = parseInt(page as string, 10);
      const limitNum = parseInt(limit as string, 10);
      const offset = (pageNum - 1) * limitNum;

      const [reviews, totalCount] = await Promise.all([
        prisma.review.findMany({
          where: {
            propertyId,
            reviewSelection: {
              selectedForDisplay: true,
            },
          },
          include: {
            reviewCategories: true,
          },
          orderBy: { submittedAt: 'desc' },
          skip: offset,
          take: limitNum,
        }),
        prisma.review.count({
          where: {
            propertyId,
            reviewSelection: {
              selectedForDisplay: true,
            },
          },
        }),
      ]);

      // Calculate statistics for public display
      const overallAverage = reviews.reduce((acc, review) => acc + (review.rating || 0), 0) / reviews.length;
      
      res.json({
        status: 'success',
        result: {
          reviews: reviews.map(review => ({
            id: review.id,
            rating: review.rating,
            publicReview: review.publicReview,
            guestName: review.guestName,
            submittedAt: review.submittedAt,
            categories: review.reviewCategories.map(cat => ({
              category: cat.category,
              rating: cat.rating,
            })),
          })),
          statistics: {
            totalReviews: totalCount,
            averageRating: Math.round((overallAverage || 0) * 10) / 10,
          },
        },
        pagination: {
          page: pageNum,
          limit: limitNum,
          total: totalCount,
          totalPages: Math.ceil(totalCount / limitNum),
        },
      });

    } catch (error) {
      console.error('Error fetching public reviews:', error);
      res.status(500).json({
        status: 'error',
        message: 'Failed to fetch public reviews',
        error: error instanceof Error ? error.message : 'Unknown error',
      });
    }
  }
}
