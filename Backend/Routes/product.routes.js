const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const { uploadProductMedia } = require('../middlewares/uploadsMiddleware');
const productController = require('../Controllers/product.controller');

router.get('/', productController.getProducts);
router.get('/admin', authenticate, authorize('admin'), productController.getAdminProducts);
router.get('/admin/:id', authenticate, authorize('admin'), productController.getAdminProductById);
router.get('/:id', productController.getProductById);
router.post('/', authenticate, authorize('admin'), productController.createProduct);
router.patch('/:id', authenticate, authorize('admin'), productController.updateProduct);
router.patch('/:id/visibility', authenticate, authorize('admin'), productController.toggleVisibility);
router.patch('/:id/stock', authenticate, authorize('admin'), productController.updateStock);
router.delete('/:id', authenticate, authorize('admin'), productController.deleteProduct);
router.post('/:productId/media', authenticate, authorize('admin'), uploadProductMedia, productController.addProductMedia);
router.patch('/:productId/media', authenticate, authorize('admin'), uploadProductMedia, productController.replaceProductMedia);
router.delete('/:productId/media', authenticate, authorize('admin'), productController.deleteProductMedia);

module.exports = router;
