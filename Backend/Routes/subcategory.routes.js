const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const subCategoryController = require('../Controllers/subcategory.controller');

router.get('/', subCategoryController.getSubCategories);
router.get('/admin', authenticate, authorize('admin'), subCategoryController.getAdminSubCategories);
router.get('/admin/:id', authenticate, authorize('admin'), subCategoryController.getAdminSubCategoryById);
router.get('/:id', subCategoryController.getSubCategoryById);
router.post('/', authenticate, authorize('admin'), subCategoryController.createSubCategory);
router.patch('/:id', authenticate, authorize('admin'), subCategoryController.updateSubCategory);
router.patch('/:id/visibility', authenticate, authorize('admin'), subCategoryController.toggleVisibility);
router.delete('/:id', authenticate, authorize('admin'), subCategoryController.deleteSubCategory);

module.exports = router;
