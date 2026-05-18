const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const verifyToken = require('../middleware/auth');

// Public Routes
router.post('/register', authController.register);
router.post('/login', authController.login);

// Protected Routes
router.use(verifyToken);

router.put('/profile', authController.uploadProfile.single('image'), authController.updateProfile);
router.put('/password', authController.changePassword);
router.delete('/account', authController.deleteAccount);

// Payment Methods
router.get('/payments', authController.getPaymentMethods);
router.post('/payments', authController.addPaymentMethod);
router.delete('/payments/:id', authController.removePaymentMethod);
router.put('/payments/:id/default', authController.setDefaultPayment);

// Addresses
router.get('/addresses', authController.getAddresses);
router.post('/addresses', authController.addAddress);
router.delete('/addresses/:id', authController.removeAddress);
router.put('/addresses/:id', authController.updateAddress);
router.put('/addresses/:id/default', authController.setDefaultAddress);

// Notifications
router.get('/notifications', authController.getNotifications);
router.put('/notifications', authController.updateNotifications);

module.exports = router;
