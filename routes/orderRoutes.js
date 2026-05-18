const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const verifyToken = require('../middleware/auth');
const checkRole = require('../middleware/role');

router.post('/', verifyToken, checkRole('consumer'), orderController.placeOrder);
router.put('/:id/status', verifyToken, checkRole('farmer'), orderController.updateStatus);
router.get('/farmer', verifyToken, checkRole('farmer'), orderController.getFarmerOrders);
router.get('/consumer', verifyToken, checkRole('consumer'), orderController.getConsumerOrders);
router.put('/:id/payment', verifyToken, checkRole('consumer'), orderController.completePayment);
router.delete('/:id', verifyToken, checkRole('consumer'), orderController.cancelOrder);

module.exports = router;
