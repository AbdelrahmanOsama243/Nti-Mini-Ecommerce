const { CartRepo, ProductRepo, UserRepo } = require('../Repos');
const { validate, addToCartSchema, updateCartQuantitySchema, objectId } = require('../Utilities/validations');

const getCart = async (req, res, next) => {
  try {
    const cart = await CartRepo.getCartByUserId(req.user._id);
    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found.',
      });
    }

    res.status(200).json({
      success: true,
      cart: {
        _id: cart._id,
        products: cart.products,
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

    const cart = await CartRepo.addItem(req.user._id, {
      productId,
      quantity,
      price: product.price,
    });

    res.status(201).json({
      success: true,
      message: 'Product added to cart.',
      cart: {
        _id: cart._id,
        products: cart.products,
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

    const cart = await CartRepo.updateItemQuantity(req.user._id, productId, quantity);

    res.status(200).json({
      success: true,
      message: 'Cart item updated.',
      cart: {
        _id: cart._id,
        products: cart.products,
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

    const cart = await CartRepo.removeItem(req.user._id, productId);

    res.status(200).json({
      success: true,
      message: 'Product removed from cart.',
      cart: {
        _id: cart._id,
        products: cart.products,
      },
    });
  } catch (error) {
    next(error);
  }
};

const clearCart = async (req, res, next) => {
  try {
    const cart = await CartRepo.clearCart(req.user._id);

    res.status(200).json({
      success: true,
      message: 'Cart cleared successfully.',
      cart: {
        _id: cart._id,
        products: cart.products,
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
};
