const express = require('express');
const router = express.Router();
const godownController = require('../controllers/godownController');
const verifyToken = require('../middleware/auth');
const checkRole = require('../middleware/role');

router.get('/', verifyToken, godownController.getGodowns);
router.post('/assign', verifyToken, checkRole('farmer'), godownController.assignGodown);
router.delete('/release/:assignmentId', verifyToken, checkRole('farmer'), godownController.releaseGodown);
router.get('/farmer/:farmerId', verifyToken, godownController.getFarmerAssignments);

module.exports = router;
