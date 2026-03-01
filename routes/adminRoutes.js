const express = require('express');
const adminController = require('../controllers/adminController');
const { isAdmin } = require('../middlewares/auth');
const upload = require('../middlewares/upload');

const router = express.Router();

// Apply admin protection per-route to avoid blocking the auth routes that fall through
// router.use(isAdmin);

router.get('/admin/dashboard', isAdmin, adminController.getDashboard);
router.get('/admin/products', isAdmin, adminController.getProducts);
router.get('/admin/users', isAdmin, adminController.getUsers);

router.get('/add-product', isAdmin, adminController.getAddProduct);
router.post('/add-product', isAdmin, upload.fields([
    { name: 'primaryImage', maxCount: 1 },
    { name: 'secondaryImages', maxCount: 5 }
]), adminController.postAddProduct);

router.get('/edit-product/:id', isAdmin, adminController.getEditProduct);
router.post('/edit-product/:id', isAdmin, upload.fields([
    { name: 'primaryImage', maxCount: 1 },
    { name: 'secondaryImages', maxCount: 5 }
]), adminController.postEditProduct);

router.delete('/delete-image', isAdmin, adminController.deleteImage);
router.delete('/delete-product/:id', isAdmin, adminController.deleteProduct);

module.exports = router;
