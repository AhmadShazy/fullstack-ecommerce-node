const { JsonModel } = require('../config/database');
const Product = new JsonModel('Product');
module.exports = Product;
