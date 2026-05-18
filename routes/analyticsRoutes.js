const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const verifyToken = require('../middleware/auth');
const checkRole = require('../middleware/role');

// ── New single-call dashboard stats ──────────────────────────────────────────
router.get('/dashboard-stats', verifyToken, checkRole('farmer'), analyticsController.getDashboardStats);
router.get('/product-revenue-summary', verifyToken, checkRole('farmer'), analyticsController.getProductRevenueSummary);

// ── Existing routes ───────────────────────────────────────────────────────────
router.get('/revenue',           verifyToken, checkRole('farmer'), analyticsController.getRevenue);
router.get('/top-products',      verifyToken, checkRole('farmer'), analyticsController.getTopProducts);
router.get('/by-season',         verifyToken, checkRole('farmer'), analyticsController.getBySeason);
router.get('/order-status',      verifyToken, checkRole('farmer'), analyticsController.getOrderStatus);
router.get('/category-averages', verifyToken, analyticsController.getCategoryAverages);

module.exports = router;
