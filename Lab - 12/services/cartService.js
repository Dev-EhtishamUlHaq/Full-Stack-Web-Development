const createCartModel = require('../models/Cart');
const { BadRequestException, NotFoundException } = require('../common/exceptions');

function parseId(value) {
    if (!/^[1-9]\d{0,8}$/.test(String(value))) throw new BadRequestException('Invalid ID');
    return Number(value);
}

function quantity(qty) {
    if (!Number.isInteger(qty) || qty < 1 || qty > 10) {
        throw new BadRequestException('Quantity must be between 1 and 10.');
    }
    return qty;
}

module.exports = cartId => {
    const cart = createCartModel(cartId);
    return {
        getAll: () => cart.findAll(),
        getById: id => cart.findById(parseId(id)),
        async create({ productId, qty }) {
            const item = await cart.create(parseId(productId), quantity(qty));
            if (!item) throw new NotFoundException('Product not found');
            return item;
        },
        update: (id, { qty }) => cart.updateById(parseId(id), quantity(qty)),
        delete: id => cart.deleteById(parseId(id)),
        clear: () => cart.clear()
    };
};
