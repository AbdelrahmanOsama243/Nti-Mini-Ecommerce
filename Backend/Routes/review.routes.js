const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const reviewController = require('../Controllers/review.controller');

// Public routes
router.get('/', reviewController.getReviews);

// Customer routes
router.post('/', authenticate, reviewController.createReview);
router.patch('/:reviewId', authenticate, reviewController.updateReview);
router.delete('/:reviewId', authenticate, reviewController.deleteReview);

// Admin routes
router.get('/admin/all-reviews', authenticate, authorize('admin'), reviewController.getAllReviews);
router.patch('/admin/:reviewId/visibility', authenticate, authorize('admin'), reviewController.toggleReviewVisibility);
router.delete('/admin/:reviewId', authenticate, authorize('admin'), reviewController.deleteReviewAdmin);

module.exports = router;
