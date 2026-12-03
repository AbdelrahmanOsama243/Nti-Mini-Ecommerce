const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const mainCategoryController = require('../Controllers/maincategory.controller');

// Public routes
router.get('/', mainCategoryController.getMainCategories);
router.get('/:id', mainCategoryController.getMainCategoryById);

// Admin routes
router.post('/', authenticate, authorize('admin'), mainCategoryController.createMainCategory);
router.patch('/:id', authenticate, authorize('admin'), mainCategoryController.updateMainCategory);
router.patch('/:id/visibility', authenticate, authorize('admin'), mainCategoryController.toggleVisibility);
router.delete('/:id', authenticate, authorize('admin'), mainCategoryController.deleteMainCategory);

module.exports = router;
