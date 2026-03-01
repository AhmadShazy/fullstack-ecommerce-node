const isAuth = (req, res, next) => {
    if (req.session.userId) {
        next();
    } else {
        res.redirect('/login');
    }
};

const isAdmin = (req, res, next) => {
    if (req.session.userId && req.session.role === 'admin') {
        next();
    } else {
        res.render('error', {
            message: 'Access Denied: Admin authentication required',
            isAdmin: false,
            user: req.session.userId ? { username: req.session.username } : null
        });
    }
};

module.exports = { isAuth, isAdmin };
