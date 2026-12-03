const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const subCategoryController = require('../Controllers/subcategory.controller');

// Public routes
router.get('/', subCategoryController.getSubCategories);
router.get('/:id', subCategoryController.getSubCategoryById);

// Admin routes
router.post('/', authenticate, authorize('admin'), subCategoryController.createSubCategory);
router.patch('/:id', authenticate, authorize('admin'), subCategoryController.updateSubCategory);
router.patch('/:id/visibility', authenticate, authorize('admin'), subCategoryController.toggleVisibility);
router.delete('/:id', authenticate, authorize('admin'), subCategoryController.deleteSubCategory);

module.exports = router;
