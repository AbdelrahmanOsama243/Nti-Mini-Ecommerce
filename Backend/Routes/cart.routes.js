const express = require('express');
const router = express.Router();
const { authenticate } = require('../middlewares/authMiddleware');
const cartController = require('../Controllers/cart.controller');

app.use(authenticate)
router.get('/', cartController.getCart);
router.post('/items', cartController.addToCart);
router.patch('/items/:productId', cartController.updateCartItem);
router.delete('/items/:productId', cartController.removeFromCart);
router.delete('/', cartController.clearCart);

module.exports = router;
