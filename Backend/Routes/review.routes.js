const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const reviewController = require('../Controllers/review.controller');

router.get('/', reviewController.getReviews);
router.post('/', authenticate, reviewController.createReview);
router.patch('/:reviewId', authenticate, reviewController.updateReview);
router.delete('/:reviewId', authenticate, reviewController.deleteReview);
router.get('/admin/all-reviews', authenticate, authorize('admin'), reviewController.getAllReviews);
router.patch('/admin/:reviewId/visibility', authenticate, authorize('admin'), reviewController.toggleReviewVisibility);
router.delete('/admin/:reviewId', authenticate, authorize('admin'), reviewController.deleteReviewAdmin);

module.exports = router;
