import { Router } from 'express';
import { PropertyController } from '../controllers/propertyController';

const router = Router();

/**
 * Property Routes
 */

// GET /api/properties - List all properties with review statistics
router.get('/', PropertyController.getProperties);

// GET /api/properties/:id - Get specific property with detailed stats
router.get('/:id', PropertyController.getProperty);

export default router;
