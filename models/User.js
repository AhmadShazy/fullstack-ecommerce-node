const { JsonModel } = require('../config/database');
const User = new JsonModel('User');
module.exports = User;
