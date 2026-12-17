const { Cart, User } = require('../Models/index');
const BaseRepo = require('./Base.repo.js');

class CartRepo extends BaseRepo {
  constructor() {
    super(Cart);
  }

  async getCartByUserId(userId) {
    return this.model
      .findOne({ userId, isDeleted: false })
      .populate({
        path: 'products.product',
        select: 'name slug price stock images isVisible isDeleted',
      });
  }

  isCheckoutLocked(cart) {
    return !!(
      cart?.checkoutKey
      && cart.checkoutLockExpiresAt
      && cart.checkoutLockExpiresAt > new Date()
    );
  }

  async claimCheckout(userId, cartId, revision, checkoutKey) {
    const now = new Date();
    return this.model.findOneAndUpdate(
      {
        _id: cartId,
        userId,
        isDeleted: false,
        $and: [
          revision === 0
            ? { $or: [{ revision: 0 }, { revision: { $exists: false } }] }
            : { revision },
          {
            $or: [
              { checkoutKey: null },
              { checkoutLockExpiresAt: { $lte: now } },
            ],
          },
        ],
      },
      {
        $set: {
          checkoutKey,
          checkoutLockExpiresAt: new Date(now.getTime() + 2 * 60 * 1000),
        },
      },
      { new: true }
    ).select('+checkoutKey +checkoutLockExpiresAt');
  }

  async releaseCheckout(userId, cartId, checkoutKey) {
    return this.model.updateOne(
      { _id: cartId, userId, checkoutKey },
      { $set: { checkoutKey: null, checkoutLockExpiresAt: null } }
    );
  }

  async completeCheckout(userId, cartId, revision, checkoutKey) {
    const updatedCart = await this.model.findOneAndUpdate(
      {
        _id: cartId,
        userId,
        isDeleted: false,
        checkoutKey,
        $or: revision === 0
          ? [{ revision: 0 }, { revision: { $exists: false } }]
          : [{ revision }],
      },
      {
        $set: {
          products: [],
          checkoutKey: null,
          checkoutLockExpiresAt: null,
          priceReviewKey: null,
        },
        $inc: { revision: 1 },
      },
      { new: true }
    );
    return {
      cleared: !!updatedCart,
      cart: updatedCart ?? await this.getCartByUserId(userId),
    };
  }

  assertCheckoutUnlocked(cart) {
    if (this.isCheckoutLocked(cart)) {
      const error = new Error('Checkout is in progress. Please retry with the same checkout attempt.');
      error.statusCode = 409;
      throw error;
    }
  }

  /**
   * Returns the active cart for a user, creating an empty one when missing.
   * Uses an atomic upsert backed by the partial unique index on
   * { userId } where isDeleted: false, so concurrent requests cannot create
   * duplicate active carts.
   */
  async getOrCreateCart(userId) {
    const user = await User.findOne({ _id: userId, isDeleted: false });
    if (!user) {
      const error = new Error('User not found or inactive.');
      error.statusCode = 401;
      throw error;
    }

    let cart = await this.model.findOne({ userId, isDeleted: false });
    if (cart) {
      return cart;
    }

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        cart = await this.model.findOneAndUpdate(
          { userId, isDeleted: false },
          {
            $setOnInsert: {
              userId,
              products: [],
              isDeleted: false,
              deletedAt: null,
            },
          },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
        return cart;
      } catch (error) {
        // Another concurrent request created the active cart first.
        if (error && error.code === 11000) {
          cart = await this.model.findOne({ userId, isDeleted: false });
          if (cart) {
            return cart;
          }
          continue;
        }
        throw error;
      }
    }

    return this.model.findOne({ userId, isDeleted: false });
  }

  async addItem(userId, { productId, quantity = 1, price }) {
    const cart = await this.getOrCreateCart(userId);
    this.assertCheckoutUnlocked(cart);
    const existingIndex = cart.products.findIndex(
      (p) => p.product.toString() === productId.toString()
    );

    if (existingIndex > -1) {
      cart.products[existingIndex].quantity += quantity;
      cart.products[existingIndex].price = price;
      cart.products[existingIndex].previousPrice = null;
      cart.products[existingIndex].isPriceChanged = false;
    } else {
      cart.products.push({
        product: productId,
        quantity,
        price,
        previousPrice: null,
        isPriceChanged: false,
      });
    }

    cart.priceReviewKey = null;
    cart.revision += 1;
    return cart.save();
  }

  /**
   * Updates an item quantity only when the user already has an active cart
   * containing that product. Returns null when no matching cart/item exists.
   */
  async updateItemQuantity(userId, productId, quantity) {
    const cart = await this.model.findOne({ userId, isDeleted: false });
    if (!cart) {
      return null;
    }
    this.assertCheckoutUnlocked(cart);

    const item = cart.products.find(
      (p) => p.product.toString() === productId.toString()
    );
    if (!item) {
      return null;
    }

    if (quantity <= 0) {
      return this.removeItem(userId, productId);
    }

    item.quantity = quantity;
    cart.priceReviewKey = null;
    cart.revision += 1;
    return cart.save();
  }

  /**
   * Removes an item only when an active cart exists. Returns null when the
   * user has no cart.
   */
  async removeItem(userId, productId) {
    const cart = await this.model.findOne({ userId, isDeleted: false });
    if (!cart) {
      return null;
    }
    this.assertCheckoutUnlocked(cart);

    cart.products = cart.products.filter(
      (p) => p.product.toString() !== productId.toString()
    );

    cart.priceReviewKey = null;
    cart.revision += 1;
    return cart.save();
  }

  async clearCart(userId) {
    const cart = await this.getOrCreateCart(userId);
    this.assertCheckoutUnlocked(cart);
    cart.products = [];
    cart.priceReviewKey = null;
    cart.revision += 1;
    return cart.save();
  }

  async syncProductPrices(userId, latestProductsMap, priceReviewKey) {
    const cart = await this.model.findOne({ userId, isDeleted: false });
    if (!cart || cart.products.length === 0) return cart;
    if (this.isCheckoutLocked(cart)) return cart;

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
      if (priceReviewKey) cart.priceReviewKey = priceReviewKey;
      cart.revision += 1;
      await cart.save();
    }

    return cart;
  }
}

module.exports = new CartRepo();
