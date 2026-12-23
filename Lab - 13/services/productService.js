const productModel = require('../models/Product');

module.exports = {
    getAll: () => productModel.findAll(),
    getById: id => productModel.findById(id),
    create: data => productModel.create(data),
    update: (id, data) => productModel.updateById(id, data),
    delete: id => productModel.deleteById(id)
};
