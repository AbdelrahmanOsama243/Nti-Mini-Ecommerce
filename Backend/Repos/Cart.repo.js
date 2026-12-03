const { Cart } = require('../Models/index');
const BaseRepo = require('./Base.repo.js');

class CartRepo extends BaseRepo {
  constructor() {
    super(Cart);
  }

  calculateSubTotal(products) {
    return products.reduce((sum, item) => sum + (item.quantity * item.price), 0);
  }

  async getCartByUserId(userId) {
    return this.model
      .findOne({ userId, isDeleted: false })
      .populate({
        path: 'products.product',
        select: 'name slug price stock images isVisible isDeleted',
      });
  }

  async getOrCreateCart(userId) {
    let cart = await this.model.findOne({ userId, isDeleted: false });
    if (!cart) {
      cart = await this.create({
        userId,
        products: [],
        subTotal: 0,
        Totalprice: 0,
      });
    }
    return cart;
  }

  async addItem(userId, { productId, quantity = 1, price }) {
    const cart = await this.getOrCreateCart(userId);
    const existingIndex = cart.products.findIndex(
      (p) => p.product.toString() === productId.toString()
    );

    if (existingIndex > -1) {
      cart.products[existingIndex].quantity += quantity;
      cart.products[existingIndex].price = price;
    } else {
      cart.products.push({
        product: productId,
        quantity,
        price,
        previousPrice: null,
        isPriceChanged: false,
      });
    }

    const total = this.calculateSubTotal(cart.products);
    cart.subTotal = total;
    cart.Totalprice = total;

    return cart.save();
  }

  async updateItemQuantity(userId, productId, quantity) {
    const cart = await this.getOrCreateCart(userId);
    const item = cart.products.find(
      (p) => p.product.toString() === productId.toString()
    );

    if (!item) {
      throw new Error('Product not found in cart');
    }

    if (quantity <= 0) {
      return this.removeItem(userId, productId);
    }

    item.quantity = quantity;
    const total = this.calculateSubTotal(cart.products);
    cart.subTotal = total;
    cart.Totalprice = total;

    return cart.save();
  }

  async removeItem(userId, productId) {
    const cart = await this.getOrCreateCart(userId);
    cart.products = cart.products.filter(
      (p) => p.product.toString() !== productId.toString()
    );

    const total = this.calculateSubTotal(cart.products);
    cart.subTotal = total;
    cart.Totalprice = total;

    return cart.save();
  }

  async clearCart(userId) {
    const cart = await this.getOrCreateCart(userId);
    cart.products = [];
    cart.subTotal = 0;
    cart.Totalprice = 0;

    return cart.save();
  }

  async syncProductPrices(userId, latestProductsMap) {
    const cart = await this.model.findOne({ userId, isDeleted: false });
    if (!cart || cart.products.length === 0) return cart;

    let hasChanges = false;

    cart.products.forEach((item) => {
      const prodId = item.product.toString();
      const currentProduct = latestProductsMap[prodId];

      if (currentProduct && currentProduct.price !== item.price) {
        item.previousPrice = item.price;
        item.price = currentProduct.price;
        item.isPriceChanged = true;
        hasChanges = true;
      }
    });

    if (hasChanges) {
      const total = this.calculateSubTotal(cart.products);
      cart.subTotal = total;
      cart.Totalprice = total;
      await cart.save();
    }

    return cart;
  }
}

module.exports = new CartRepo();
