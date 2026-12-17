const { CartRepo, ProductRepo, UserRepo } = require('../Repos');
const { validate, addToCartSchema, updateCartQuantitySchema, mergeCartSchema, objectId } = require('../Utilities/validations');

const getCart = async (req, res, next) => {
  try {
    await CartRepo.getOrCreateCart(req.user._id);
    const cart = await CartRepo.getCartByUserId(req.user._id);

    res.status(200).json({
      success: true,
      cart: {
        _id: cart._id,
        products: cart.products,
        revision: cart.revision,
      },
    });
  } catch (error) {
    next(error);
  }
};

const addToCart = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(addToCartSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const { product: productId, quantity } = value;

    const product = await ProductRepo.getById(productId);
    if (!product || product.isDeleted || !product.isVisible) {
      return res.status(400).json({
        success: false,
        message: 'Product is not available.',
      });
    }

    if (product.stock <= 0) {
      return res.status(400).json({
        success: false,
        message: 'Product is out of stock.',
      });
    }

    if (quantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} units available.`,
      });
    }

    await CartRepo.addItem(req.user._id, {
      productId,
      quantity,
      price: product.price,
    });
    const cart = await CartRepo.getCartByUserId(req.user._id);

    res.status(201).json({
      success: true,
      message: 'Product added to cart.',
      cart: {
        _id: cart._id,
        products: cart.products,
        revision: cart.revision,
      },
    });
  } catch (error) {
    next(error);
  }
};

const updateCartItem = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { isValid: idValid } = validate(objectId, productId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const { isValid, message, value } = validate(updateCartQuantitySchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const { quantity } = value;

    const product = await ProductRepo.getById(productId);
    if (!product || product.isDeleted || !product.isVisible) {
      return res.status(400).json({
        success: false,
        message: 'Product is not available.',
      });
    }

    if (quantity > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} units available.`,
      });
    }

    const existingCart = await CartRepo.getCartByUserId(req.user._id);
    if (!existingCart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found.',
      });
    }
    const hasProduct = existingCart.products.some((item) => {
      const productIdValue = item.product && item.product._id ? item.product._id : item.product;
      return String(productIdValue) === String(productId);
    });
    if (!hasProduct) {
      return res.status(404).json({
        success: false,
        message: 'Product not found in cart.',
      });
    }

    await CartRepo.updateItemQuantity(req.user._id, productId, quantity);
    const cart = await CartRepo.getCartByUserId(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Cart item updated.',
      cart: {
        _id: cart._id,
        products: cart.products,
        revision: cart.revision,
      },
    });
  } catch (error) {
    next(error);
  }
};

const removeFromCart = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const { isValid: idValid } = validate(objectId, productId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID format.',
      });
    }

    const existingCart = await CartRepo.getCartByUserId(req.user._id);
    if (!existingCart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found.',
      });
    }
    const hasProduct = existingCart.products.some((item) => {
      const productIdValue = item.product && item.product._id ? item.product._id : item.product;
      return String(productIdValue) === String(productId);
    });
    if (!hasProduct) {
      return res.status(404).json({
        success: false,
        message: 'Product not found in cart.',
      });
    }

    await CartRepo.removeItem(req.user._id, productId);
    const cart = await CartRepo.getCartByUserId(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Product removed from cart.',
      cart: {
        _id: cart._id,
        products: cart.products,
        revision: cart.revision,
      },
    });
  } catch (error) {
    next(error);
  }
};

const clearCart = async (req, res, next) => {
  try {
    await CartRepo.clearCart(req.user._id);
    const cart = await CartRepo.getCartByUserId(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Cart cleared successfully.',
      cart: {
        _id: cart._id,
        products: cart.products,
        revision: cart.revision,
      },
    });
  } catch (error) {
    next(error);
  }
};

const mergeCart = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(mergeCartSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const { items } = value;
    const userId = req.user._id;

    // Combine duplicate productIds from the guest cart into a single quantity per product.
    const combined = {};
    for (const item of items) {
      const pid = item.productId.toString();
      combined[pid] = (combined[pid] || 0) + item.quantity;
    }

    const productIds = Object.keys(combined);

    // Validate every product before changing anything (all-or-nothing merge).
    const productMap = {};
    for (const pid of productIds) {
      const product = await ProductRepo.getById(pid);
      if (!product || product.isDeleted || !product.isVisible) {
        return res.status(400).json({
          success: false,
          message: `Product ${pid} is not available.`,
        });
      }
      if (product.stock <= 0) {
        return res.status(400).json({
          success: false,
          message: `Product ${product.name} is out of stock.`,
        });
      }
      productMap[pid] = product;
    }

    // Get or create the authenticated user's cart.
    const cart = await CartRepo.getOrCreateCart(userId);
    if (CartRepo.isCheckoutLocked(cart)) {
      return res.status(409).json({
        success: false,
        message: 'Checkout is in progress. Try again after it completes.',
      });
    }

    // Index existing cart items by product id.
    const existingById = {};
    for (const item of cart.products) {
      existingById[item.product.toString()] = item;
    }

    // Build the merged product list in memory.
    const mergedProducts = cart.products.map((item) => ({ ...item }));

    for (const pid of productIds) {
      const guestQty = combined[pid];
      const product = productMap[pid];
      const existing = existingById[pid];

      if (existing) {
        const newQty = existing.quantity + guestQty;
        if (newQty > product.stock) {
          return res.status(400).json({
            success: false,
            message: `Only ${product.stock} units available for ${product.name}.`,
          });
        }
        const oldPrice = existing.price;
        existing.quantity = newQty;
        existing.price = product.price;
        existing.previousPrice = oldPrice !== product.price ? oldPrice : null;
        existing.isPriceChanged = oldPrice !== product.price;
      } else {
        if (guestQty > product.stock) {
          return res.status(400).json({
            success: false,
            message: `Only ${product.stock} units available for ${product.name}.`,
          });
        }
        mergedProducts.push({
          product: pid,
          quantity: guestQty,
          price: product.price,
          previousPrice: null,
          isPriceChanged: false,
        });
      }
    }

    cart.products = mergedProducts;
    cart.priceReviewKey = null;
    cart.revision += 1;

    await cart.save();

    // Return the cart with populated product details for the frontend.
    const populatedCart = await CartRepo.getCartByUserId(userId);

    res.status(200).json({
      success: true,
      message: 'Guest cart merged successfully.',
      data: {
        _id: populatedCart._id,
        products: populatedCart.products,
        revision: populatedCart.revision,
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  mergeCart,
};
