const fs = require('fs');
const path = require('path');
const Product = require('../models/Product');
const User = require('../models/User');

const getDashboard = async (req, res) => {
    try {
        const products = await Product.findAll();
        const users = await User.findAll();

        res.render('admin/dashboard', {
            totalProducts: products.length,
            totalUsers: users.length,
            user: req.session.userId ? { username: req.session.username } : null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error loading dashboard');
    }
};

const getProducts = async (req, res) => {
    try {
        const products = await Product.findAll();
        res.render('admin/products', {
            products,
            user: req.session.userId ? { username: req.session.username } : null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error loading products list');
    }
};

const getUsers = async (req, res) => {
    try {
        const users = await User.findAll();
        res.render('admin/users', {
            users,
            user: req.session.userId ? { username: req.session.username } : null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error loading users list');
    }
};

const getAddProduct = (req, res) => {
    res.render('admin/add-product', {
        isAdmin: true,
        user: req.session.userId ? { username: req.session.username } : null
    });
};

const postAddProduct = async (req, res) => {
    try {
        const { title, price, description, category, stock } = req.body;

        const primaryImage = req.files['primaryImage'] ? req.files['primaryImage'][0].filename : '';
        const secondaryImages = req.files['secondaryImages'] ? req.files['secondaryImages'].map(f => f.filename) : [];

        await Product.create({
            title,
            price: parseFloat(price),
            description,
            category: category || 'Uncategorized',
            stock: parseInt(stock, 10) || 0,
            primaryImage,
            secondaryImages
        });

        res.redirect('/admin/products');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error adding product');
    }
};

const getEditProduct = async (req, res) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) {
            return res.render('error', {
                message: 'Product not found',
                isAdmin: true,
                user: req.session.userId ? { username: req.session.username } : null
            });
        }
        res.render('admin/edit-product', {
            product,
            isAdmin: true,
            user: req.session.userId ? { username: req.session.username } : null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error locating product');
    }
};

const postEditProduct = async (req, res) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) return res.redirect('/');

        product.title = req.body.title;
        product.price = parseFloat(req.body.price);
        product.description = req.body.description;
        product.category = req.body.category || 'Uncategorized';
        product.stock = parseInt(req.body.stock, 10) || 0;

        if (req.files['primaryImage']) {
            if (product.primaryImage) {
                try { fs.unlinkSync(path.join('public/images/', product.primaryImage)); } catch (err) { }
            }
            product.primaryImage = req.files['primaryImage'][0].filename;
        }

        if (req.files['secondaryImages']) {
            const newSecondaryImages = req.files['secondaryImages'].map(f => f.filename);
            product.secondaryImages = [...product.secondaryImages, ...newSecondaryImages];
        }

        await product.save();
        res.redirect('/admin/products');
    } catch (err) {
        console.error(err);
        res.status(500).send('Error updating product');
    }
};

const deleteImage = async (req, res) => {
    try {
        const { productId, imageName, imageType } = req.body;
        const product = await Product.findByPk(productId);

        if (!product) {
            return res.json({ success: false, message: 'Product not found' });
        }

        try { fs.unlinkSync(path.join('public/images/', imageName)); } catch (err) { }

        if (imageType === 'secondary') {
            product.secondaryImages = product.secondaryImages.filter(img => img !== imageName);
            await product.save();
        }

        res.json({ success: true, message: 'Image deleted successfully' });
    } catch (err) {
        console.error(err);
        res.json({ success: false, message: 'Failed to delete image' });
    }
};

const deleteProduct = async (req, res) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) {
            return res.json({ success: false, message: 'Product not found' });
        }

        // Delete physical images first
        try {
            if (product.primaryImage) {
                fs.unlinkSync(path.join('public/images/', product.primaryImage));
            }
            product.secondaryImages.forEach(img => {
                try { fs.unlinkSync(path.join('public/images/', img)); } catch (err) { }
            });
        } catch (err) { console.error('Error unlinking files', err); }

        await product.destroy();
        res.json({ success: true, message: 'Product deleted successfully' });
    } catch (err) {
        console.error(err);
        res.json({ success: false, message: 'Server error deleting product' });
    }
};

module.exports = {
    getDashboard,
    getProducts,
    getUsers,
    getAddProduct,
    postAddProduct,
    getEditProduct,
    postEditProduct,
    deleteImage,
    deleteProduct
};
