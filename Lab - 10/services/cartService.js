const cartModel = require('../models/Cart');

module.exports = {
    getAll: () => cartModel.findAll(),
    getById: id => cartModel.findById(id),
    create: data => cartModel.create(data),
    update: (id, data) => cartModel.updateById(id, data),
    delete: id => cartModel.deleteById(id)
};
