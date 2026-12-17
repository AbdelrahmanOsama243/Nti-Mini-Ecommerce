const express = require('express');
const router = express.Router();
const { authenticate, authorize } = require('../middlewares/authMiddleware');
const adminStatsController = require('../Controllers/admin.stats.controller');

router.get('/stats', authenticate, authorize('admin'), adminStatsController.getAdminStats);

module.exports = router;
