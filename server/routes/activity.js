const express = require('express');
const router = express.Router();
const { getRecentActivity, logCollection, getDashboardStats, getAnalytics } = require('../controllers/activityController');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, getRecentActivity);
router.post('/collect', protect, authorize('admin', 'collector'), logCollection);
router.get('/dashboard', protect, getDashboardStats);
router.get('/analytics', protect, authorize('admin', 'viewer'), getAnalytics);

module.exports = router;
