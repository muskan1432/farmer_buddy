const express = require('express');
const router = express.Router();
const cartController = require('../controllers/cartController');
const verifyToken = require('../middleware/auth');

router.use(verifyToken); // All cart routes are protected

router.get('/', cartController.getCart);
router.post('/', cartController.addToCart);
router.delete('/', cartController.clearCart);
router.put('/:id', cartController.updateQuantity);
router.put('/:id/save', cartController.saveForLater);
router.put('/:id/move-to-cart', cartController.moveToCart);
router.delete('/:id', cartController.removeFromCart);

module.exports = router;
