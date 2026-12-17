const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const orderController = require('../Controllers/order.controller');

router.post('/', authenticate, authorize('customer'), orderController.createOrder);
router.get('/', authenticate, orderController.getMyOrders);
router.get('/:orderId', authenticate, orderController.getOrderById);
router.patch('/:orderId/items', authenticate, orderController.updateOrderItems);
router.patch('/:orderId/cancel', authenticate, orderController.cancelOrder);
router.patch('/:orderId/reject', authenticate, orderController.rejectOrder);
router.get('/admin/all-orders', authenticate, authorize('admin'), orderController.getAllOrders);
router.get('/admin/pending-orders', authenticate, authorize('admin'), orderController.getPendingOrders);
router.get('/admin/:orderId', authenticate, authorize('admin'), orderController.getOrderByIdAdmin);
router.patch('/admin/:orderId/status', authenticate, authorize('admin'), orderController.updateOrderStatus);
router.patch('/admin/:orderId/cancel', authenticate, authorize('admin'), orderController.cancelOrderAdmin);
router.patch('/admin/:orderId/refund', authenticate, authorize('admin'), orderController.refundOrder);

module.exports = router;
