import { Router } from 'express';
import { ReviewController } from '../controllers/reviewController';

const router = Router();

/**
 * Review Routes
 */

// GET /api/reviews/hostaway - Fetch reviews from Hostaway (mock)
router.get('/hostaway', ReviewController.getHostawayReviews);

// GET /api/reviews/public/:propertyId - Get public approved reviews for a property
router.get('/public/:propertyId', ReviewController.getPublicReviews);

// GET /api/reviews/:propertyId - Get all reviews for a property (admin)
router.get('/:propertyId', ReviewController.getPropertyReviews);

// PATCH /api/reviews/:id/display - Toggle review display status (admin)
router.patch('/:id/display', ReviewController.toggleReviewDisplay);

export default router;
