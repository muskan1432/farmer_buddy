const express = require('express');
const router = express.Router();
const notificationController = require('../controllers/notificationController');
const verifyToken = require('../middleware/auth');

router.post('/', verifyToken, notificationController.createNotification);
router.get('/:userId', verifyToken, notificationController.getNotifications);
router.put('/:id/read', verifyToken, notificationController.markAsRead);
router.put('/read-all/:userId', verifyToken, notificationController.readAll);

module.exports = router;
