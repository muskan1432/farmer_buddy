const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const verifyToken = require('../middleware/auth');

router.post('/', verifyToken, reviewController.submitReview);
router.get('/product/:productId', reviewController.getProductReviews);

module.exports = router;
