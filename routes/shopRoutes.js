const express = require('express');
const shopController = require('../controllers/shopController');

const router = express.Router();

router.get('/', shopController.getHome);
router.get('/product/:id', shopController.getProduct);
router.get('/cart', shopController.getCart);
router.post('/add-to-cart', shopController.postAddToCart);
router.delete('/remove-from-cart/:productId', shopController.deleteFromCart);
router.patch('/cart/update/:productId/:action', shopController.modifyCartQuantity);
router.get('/seed-database', shopController.seedData);

module.exports = router;
