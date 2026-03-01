const bcrypt = require('bcryptjs');
const User = require('../models/User');

const getLogin = (req, res) => {
    if (req.session.userId) {
        return res.redirect('/');
    }
    res.render('login', { error: null, isAdmin: false, user: null });
};

const postLogin = async (req, res) => {
    const { username, password } = req.body;

    try {
        const user = await User.findOne({ where: { username } });
        if (!user) {
            return res.render('login', { error: 'Invalid credentials.', isAdmin: false, user: null });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.render('login', { error: 'Invalid credentials.', isAdmin: false, user: null });
        }

        // Set session
        req.session.userId = user.id;
        req.session.username = user.username;
        req.session.role = user.role;
        req.session.isAdmin = user.role === 'admin';

        if (req.session.isAdmin) {
            res.redirect('/admin/dashboard');
        } else {
            res.redirect('/');
        }
    } catch (err) {
        console.error(err);
        res.render('login', { error: 'Server error during login.', isAdmin: false, user: null });
    }
};

const getRegister = (req, res) => {
    if (req.session.userId) {
        return res.redirect('/');
    }
    res.render('register', { error: null, success: null, isAdmin: false, user: null });
};

const postRegister = async (req, res) => {
    const { username, password, confirmPassword } = req.body;

    if (password !== confirmPassword) {
        return res.render('register', { error: 'Passwords do not match.', success: null, isAdmin: false, user: null });
    }

    try {
        const existingUser = await User.findOne({ where: { username } });
        if (existingUser) {
            return res.render('register', { error: 'Username already exists.', success: null, isAdmin: false, user: null });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        await User.create({
            username,
            password: hashedPassword,
            role: 'user' // default to user
        });

        res.render('login', { error: null, success: 'Registration successful! Please log in.', isAdmin: false, user: null });
    } catch (err) {
        console.error(err);
        res.render('register', { error: 'Server error during registration.', success: null, isAdmin: false, user: null });
    }
};

const logout = (req, res) => {
    req.session.destroy();
    res.redirect('/');
};

module.exports = {
    getLogin,
    postLogin,
    getRegister,
    postRegister,
    logout
};
