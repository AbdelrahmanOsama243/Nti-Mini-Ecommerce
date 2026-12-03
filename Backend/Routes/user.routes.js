const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const userController = require('../Controllers/user.controller');

// Customer routes
router.get('/me', authenticate, userController.getMe);
router.patch('/me', authenticate, userController.updateMe);

// Admin routes
router.get('/', authenticate, authorize('admin'), userController.getAllUsers);
router.get('/:userId', authenticate, authorize('admin'), userController.getUserById);

module.exports = router;
