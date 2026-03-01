const Product = require('../models/Product');
const CartItem = require('../models/CartItem');
const { Op } = require('../config/database');

const getHome = async (req, res) => {
    try {
        const searchQuery = req.query.search || '';
        const categoryQuery = req.query.category || '';

        let whereClause = {};
        if (searchQuery) {
            whereClause.title = { [Op.like]: `%${searchQuery}%` };
        }
        if (categoryQuery) {
            whereClause.category = categoryQuery;
        }

        const products = await Product.findAll({ where: whereClause });
        const categoriesRows = await Product.findAll({ attributes: ['category'], group: ['category'] });
        const categories = categoriesRows.map(c => c.category);

        res.render('home', {
            products,
            categories,
            searchQuery,
            categoryQuery,
            isAdmin: req.session.isAdmin || false,
            user: req.session.userId ? { username: req.session.username } : null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server Error loading home page');
    }
};

const getProduct = async (req, res) => {
    try {
        const product = await Product.findByPk(req.params.id);
        if (!product) {
            return res.render('error', {
                message: 'Product not found',
                isAdmin: req.session.isAdmin || false,
                user: req.session.userId ? { username: req.session.username } : null
            });
        }
        res.render('product-detail', {
            product,
            isAdmin: req.session.isAdmin || false,
            user: req.session.userId ? { username: req.session.username } : null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Server error');
    }
};

const getCart = async (req, res) => {
    try {
        let cartItems = [];
        let total = 0;

        if (req.session.userId) {
            // Fetch from DB if user is logged in
            cartItems = await CartItem.findAll({
                where: { UserId: req.session.userId },
                include: [Product]
            });
            // Format to match session structure expectations for the view
            cartItems = cartItems.map(item => ({
                dbId: item.id,
                productId: item.Product.id,
                title: item.Product.title,
                price: item.Product.price,
                quantity: item.quantity,
                image: item.Product.primaryImage
            }));
        } else {
            // Fallback to session cart for guests
            const cartMap = req.session.cart || {};
            cartItems = Object.keys(cartMap).map(key => ({
                productId: key,
                ...cartMap[key]
            }));
        }

        cartItems.forEach(item => {
            total += item.price * item.quantity;
        });

        res.render('cart', {
            cart: cartItems,
            total,
            isAdmin: req.session.isAdmin || false,
            user: req.session.userId ? { username: req.session.username } : null
        });
    } catch (err) {
        console.error(err);
        res.status(500).send('Error loading cart');
    }
};

const postAddToCart = async (req, res) => {
    const { productId, quantity } = req.body;
    const qty = parseInt(quantity) || 1;

    try {
        const product = await Product.findByPk(productId);
        if (!product) return res.redirect('/');

        if (req.session.userId) {
            // DB Cart Logic for logged-in users
            let cartItem = await CartItem.findOne({
                where: { UserId: req.session.userId, ProductId: productId }
            });

            if (cartItem) {
                cartItem.quantity += qty;
                await cartItem.save();
            } else {
                await CartItem.create({
                    quantity: qty,
                    UserId: req.session.userId,
                    ProductId: productId
                });
            }
        } else {
            // Session Cart Logic for guests
            if (!req.session.cart) req.session.cart = {};

            if (req.session.cart[productId]) {
                req.session.cart[productId].quantity += qty;
            } else {
                req.session.cart[productId] = {
                    title: product.title,
                    price: product.price,
                    quantity: qty,
                    image: product.primaryImage
                };
            }
        }

        res.redirect('/cart');
    } catch (err) {
        console.error(err);
        res.redirect('/');
    }
};

const deleteFromCart = async (req, res) => {
    const { productId } = req.params;

    try {
        if (req.session.userId) {
            await CartItem.destroy({
                where: { UserId: req.session.userId, ProductId: productId }
            });
            res.json({ success: true, message: 'Item removed from cart' });
        } else {
            if (req.session.cart && req.session.cart[productId]) {
                delete req.session.cart[productId];
                res.json({ success: true, message: 'Item removed from cart' });
            } else {
                res.json({ success: false, message: 'Item not found in cart' });
            }
        }
    } catch (err) {
        console.error(err);
        res.json({ success: false, message: 'Server error removing item' });
    }
};

const modifyCartQuantity = async (req, res) => {
    const { productId, action } = req.params;

    try {
        if (req.session.userId) {
            // Logged-in user cart
            let cartItem = await CartItem.findOne({
                where: { UserId: req.session.userId, ProductId: productId }
            });

            if (cartItem) {
                if (action === 'increase') {
                    cartItem.quantity += 1;
                    await cartItem.save();
                } else if (action === 'decrease') {
                    if (cartItem.quantity > 1) {
                        cartItem.quantity -= 1;
                        await cartItem.save();
                    } else {
                        await cartItem.destroy(); // Remove if drops below 1
                    }
                }
            }
            res.json({ success: true, message: `Quantity ${action}d` });
        } else {
            // Guest session cart
            if (req.session.cart && req.session.cart[productId]) {
                if (action === 'increase') {
                    req.session.cart[productId].quantity += 1;
                } else if (action === 'decrease') {
                    if (req.session.cart[productId].quantity > 1) {
                        req.session.cart[productId].quantity -= 1;
                    } else {
                        delete req.session.cart[productId]; // Remove item
                    }
                }
                res.json({ success: true, message: `Quantity ${action}d` });
            } else {
                res.json({ success: false, message: 'Item not found in cart' });
            }
        }
    } catch (err) {
        console.error(err);
        res.json({ success: false, message: 'Server error modifying quantity' });
    }
};

const fs = require('fs');
const path = require('path');
const https = require('https');
const { v4: uuidv4 } = require('uuid');

const seedData = async (req, res) => {
    const PRODUCTS_FILE = path.join(__dirname, '..', 'data', 'products.json');
    const IMAGES_DIR = path.join(__dirname, '..', 'public', 'images', 'dummy');

    if (!fs.existsSync(path.join(__dirname, '..', 'data'))) fs.mkdirSync(path.join(__dirname, '..', 'data'));
    if (!fs.existsSync(IMAGES_DIR)) fs.mkdirSync(IMAGES_DIR, { recursive: true });

    const downloadImage = (url, filepath) => {
        return new Promise((resolve, reject) => {
            https.get(url, (res) => {
                if (res.statusCode === 302 || res.statusCode === 301) {
                    https.get(res.headers.location, (redirectRes) => {
                        const fileStream = fs.createWriteStream(filepath);
                        redirectRes.pipe(fileStream);
                        fileStream.on('finish', () => { fileStream.close(); resolve(); });
                    }).on('error', reject);
                } else {
                    const fileStream = fs.createWriteStream(filepath);
                    res.pipe(fileStream);
                    fileStream.on('finish', () => { fileStream.close(); resolve(); });
                }
            }).on('error', reject);
        });
    };

    const dummyProducts = [
        {
            title: "Sony WH-1000XM5 Noise Canceling Headphones",
            price: 348.00,
            description: "Industry-leading noise canceling with two processors and eight microphones. Magnificent sound, engineered to perfection with the new Integrated Processor V1.",
            category: "Electronics",
            stock: 45,
            imageUrl: "https://images.unsplash.com/photo-1618366712010-f4ae9c647dcb?w=800&q=80"
        },
        {
            title: "Apple Watch Series 9 (Carbon Neutral)",
            price: 399.00,
            description: "The most powerful chip in Apple Watch ever. A magical new way to use your watch without touching the screen. A display that's twice as bright.",
            category: "Electronics",
            stock: 30,
            imageUrl: "https://images.unsplash.com/photo-1434493789847-2902a52dda8c?w=800&q=80"
        },
        {
            title: "Minimalist Leather Backpack",
            price: 129.99,
            description: "Handcrafted from premium full-grain leather. Features a padded laptop sleeve, water-resistant lining, and ergonomic shoulder straps for all-day comfort.",
            category: "Fashion",
            stock: 12,
            imageUrl: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80"
        },
        {
            title: "Ceramic Pour-Over Coffee Maker",
            price: 45.00,
            description: "Elegant ceramic design ensures optimal heat retention during brewing. Includes a reusable stainless steel mesh filter.",
            category: "Home & Garden",
            stock: 0,
            imageUrl: "https://images.unsplash.com/photo-1517487881594-2787f078ca61?w=800&q=80"
        },
        {
            title: "Yoga Mat with Alignment Lines",
            price: 68.00,
            description: "Eco-friendly, non-slip PU surface with laser-engraved alignment guides to help perfect your poses. Extra wide and thick for joint protection.",
            category: "Sports",
            stock: 25,
            imageUrl: "https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=800&q=80"
        },
        {
            title: "Mechanical Keychron K2 Keyboard",
            price: 89.99,
            description: "A versatile wireless mechanical keyboard with Mac layout. Hot-swappable switches and RGB backlight options.",
            category: "Electronics",
            stock: 8,
            imageUrl: "https://images.unsplash.com/photo-1595225476474-87563907a212?w=800&q=80"
        },
        {
            title: "Polarized Retro Sunglasses",
            price: 24.50,
            description: "Classic vintage design with UV400 protection polarized lenses. Lightweight acetate frame for durability.",
            category: "Fashion",
            stock: 150,
            imageUrl: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=800&q=80"
        },
        {
            title: "Smart Indoor Plant Garden",
            price: 149.00,
            description: "Grow fresh herbs and vegetables indoors year-round. Features automated LED grow lights and a self-watering system.",
            category: "Home & Garden",
            stock: 0,
            imageUrl: "https://images.unsplash.com/photo-1485955900006-10f4d324d411?w=800&q=80"
        }
    ];

    try {
        let existingData = [];
        if (fs.existsSync(PRODUCTS_FILE)) {
            existingData = JSON.parse(fs.readFileSync(PRODUCTS_FILE, 'utf8'));
        }

        let addedCount = 0;
        for (const prod of dummyProducts) {
            if (existingData.some(p => p.title === prod.title)) continue;

            const imgFilename = `dummy/img_${uuidv4()}.jpg`;
            const destPath = path.join(IMAGES_DIR, path.basename(imgFilename));

            await downloadImage(prod.imageUrl, destPath);

            existingData.push({
                id: uuidv4(),
                title: prod.title,
                price: prod.price,
                description: prod.description,
                category: prod.category,
                stock: prod.stock,
                primaryImage: imgFilename,
                secondaryImages: []
            });
            addedCount++;
        }

        fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(existingData, null, 2));
        res.send(`<h1>Seeding Complete!</h1><p>Successfully retrieved ${addedCount} core dummy products w/ images.</p><p><a href="/">Go Back to Home</a></p>`);
    } catch (err) {
        console.error(err);
        res.status(500).send('Seeding Failed');
    }
};

module.exports = {
    getHome,
    getProduct,
    getCart,
    postAddToCart,
    deleteFromCart,
    modifyCartQuantity,
    seedData
};
