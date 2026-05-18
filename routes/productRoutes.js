const express = require('express');
const router = express.Router();
const productController = require('../controllers/productController');
const verifyToken = require('../middleware/auth');
const checkRole = require('../middleware/role');

router.post('/', verifyToken, checkRole('farmer'), productController.upload.single('image'), productController.addProduct);
router.get('/my-products', verifyToken, checkRole('farmer'), productController.getMyProducts);
router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);
router.put('/:id', verifyToken, checkRole('farmer'), productController.upload.single('image'), productController.updateProduct);
router.delete('/:id', verifyToken, checkRole('farmer'), productController.deleteProduct);

module.exports = router;
