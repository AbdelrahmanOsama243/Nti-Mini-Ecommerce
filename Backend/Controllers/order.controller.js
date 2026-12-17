const { OrderRepo, CartRepo, ProductRepo, UserRepo, AddressRepo, PhoneNumberRepo } = require('../Repos');
const {
  validate,
  createOrderSchema,
  idempotencyKeySchema,
  updateOrderStatusSchema,
  updateOrderItemsSchema,
  objectId,
  paginationSchema,
} = require('../Utilities/validations');

const hasReference = (references = [], id) =>
  references.some((reference) => reference.toString() === id.toString());

const orderOwnerId = (order) => order.userId?._id ?? order.userId;

const checkoutCartPayload = (cart) => cart ? {
  _id: cart._id,
  products: cart.products,
  revision: cart.revision,
} : null;

const sameReference = (left, right) => left?.toString() === right?.toString();

const createOrder = async (req, res, next) => {
  let claimedCartId = null;
  let claimedCartRevision = null;
  let checkoutKey = null;
  let orderPersisted = false;
  try {
    const { isValid, message, value } = validate(createOrderSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const keyValidation = validate(idempotencyKeySchema, req.get('Idempotency-Key'));
    if (!keyValidation.isValid) {
      return res.status(400).json({ success: false, message: keyValidation.message });
    }

    const { shippingAddress, phoneNumber } = value;
    const userId = req.user._id;
    checkoutKey = keyValidation.value;

    const user = await UserRepo.getById(userId);
    if (!user || user.isDeleted || user.role !== 'customer') {
      return res.status(404).json({
        success: false,
        message: 'An active Customer account is required to place an order.',
      });
    }

    const existingOrder = await OrderRepo.findByCheckoutKey(userId, checkoutKey);
    if (existingOrder) {
      if (
        !sameReference(existingOrder.shippingAddress, shippingAddress)
        || !sameReference(existingOrder.phoneNumber, phoneNumber)
      ) {
        return res.status(409).json({
          success: false,
          message: 'This checkout attempt key has already been used for a different order request.',
        });
      }

      let cart = await CartRepo.getCartByUserId(userId);
      if (existingOrder.checkoutCartId && Number.isInteger(existingOrder.checkoutCartRevision)) {
        const completion = await CartRepo.completeCheckout(
          userId,
          existingOrder.checkoutCartId,
          existingOrder.checkoutCartRevision,
          checkoutKey
        );
        cart = completion.cart;
      }
      return res.status(200).json({
        success: true,
        message: 'This checkout attempt was already completed.',
        order: existingOrder,
        cart: checkoutCartPayload(cart),
      });
    }

    if (!hasReference(user.addresses, shippingAddress)) {
      return res.status(403).json({
        success: false,
        message: 'Invalid shipping address.',
      });
    }

    if (!hasReference(user.phoneNumbers, phoneNumber)) {
      return res.status(403).json({
        success: false,
        message: 'Invalid phone number.',
      });
    }

    let address = await AddressRepo.getById(shippingAddress);
    if (!address || address.isDeleted || (address.userId && address.userId.toString() !== user._id.toString())) {
      return res.status(404).json({
        success: false,
        message: 'Shipping address not found.',
      });
    }
    if (!address.userId) {
      if (await UserRepo.hasOtherAddressReference(user._id, shippingAddress)) {
        return res.status(403).json({ success: false, message: 'Invalid shipping address.' });
      }
      address = await AddressRepo.model.findOneAndUpdate(
        { _id: shippingAddress, isDeleted: false, userId: { $exists: false } },
        { $set: { userId: user._id } },
        { new: true }
      );
      if (!address || address.userId.toString() !== user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Invalid shipping address.' });
      }
    }

    let phone = await PhoneNumberRepo.getById(phoneNumber);
    if (!phone || phone.isDeleted || (phone.userId && phone.userId.toString() !== user._id.toString())) {
      return res.status(404).json({
        success: false,
        message: 'Phone number not found.',
      });
    }
    if (!phone.userId) {
      if (await UserRepo.hasOtherPhoneNumberReference(user._id, phoneNumber)) {
        return res.status(403).json({ success: false, message: 'Invalid phone number.' });
      }
      phone = await PhoneNumberRepo.model.findOneAndUpdate(
        { _id: phoneNumber, isDeleted: false, userId: { $exists: false } },
        { $set: { userId: user._id } },
        { new: true }
      );
      if (!phone || phone.userId.toString() !== user._id.toString()) {
        return res.status(403).json({ success: false, message: 'Invalid phone number.' });
      }
    }

    let cart = await CartRepo.model.findOne({ userId, isDeleted: false });
    if (!cart || cart.products.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cart is empty.',
      });
    }

    const productIds = [];
    for (const cartItem of cart.products) {
      const productId = cartItem.product?._id || cartItem.product;
      const idValidation = validate(objectId, productId?.toString());
      if (!idValidation.isValid) {
        return res.status(400).json({
          success: false,
          message: `Cart contains an invalid Product ID: ${productId ?? 'unknown'}.`,
        });
      }
      if (!Number.isInteger(cartItem.quantity) || cartItem.quantity < 1) {
        return res.status(400).json({
          success: false,
          message: `Cart contains an invalid quantity for Product ${productId}.`,
        });
      }
      productIds.push(idValidation.value);
    }

    const products = await ProductRepo.model.find({ _id: { $in: productIds } });
    const productMap = new Map(products.map((product) => [product._id.toString(), product]));
    const orderProducts = [];
    const changedItems = [];
    for (const cartItem of cart.products) {
      const productId = (cartItem.product?._id || cartItem.product).toString();
      const product = productMap.get(productId);
      if (!product || product.isDeleted || !product.isVisible) {
        return res.status(400).json({
          success: false,
          message: `Product ${productId} is no longer available.`,
        });
      }

      if (product.stock <= 0 || product.stock < cartItem.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for product ${product.name}.`,
        });
      }

      // Detect price changes since the customer last reviewed the cart.
      // Never trust prices from the client; compare against authoritative
      // product price from MongoDB.
      const cartPrice = cartItem.price;
      if (cartPrice !== product.price) {
        changedItems.push({
          product: product._id,
          name: product.name,
          previousPrice: cartPrice,
          currentPrice: product.price,
        });
        continue;
      }

      orderProducts.push({
        product: product._id,
        quantity: cartItem.quantity,
        price: product.price,
        previousPrice: cartItem.previousPrice ?? null,
        isPriceChanged: cartItem.isPriceChanged === true,
        isChanged: false,
      });
    }

    if (changedItems.length > 0) {
      const latestProductsMap = Object.fromEntries(
        products.map((product) => [product._id.toString(), product])
      );
      await CartRepo.syncProductPrices(userId, latestProductsMap, checkoutKey);
      const updatedCart = await CartRepo.getCartByUserId(userId);
      return res.status(409).json({
        success: false,
        message: 'Some product prices changed. Review the updated prices and place the order again to confirm.',
        changedItems,
        cart: checkoutCartPayload(updatedCart),
      });
    }

    if (cart.priceReviewKey === checkoutKey) {
      const needsReview = cart.products
        .filter((item) => item.isPriceChanged && item.previousPrice !== null)
        .map((item) => {
          const productId = (item.product?._id || item.product).toString();
          const product = productMap.get(productId);
          return {
            product: productId,
            name: product?.name || 'Product',
            previousPrice: item.previousPrice,
            currentPrice: item.price,
          };
        });
      const updatedCart = await CartRepo.getCartByUserId(userId);
      return res.status(409).json({
        success: false,
        message: 'Review the updated prices before confirming this order.',
        changedItems: needsReview,
        cart: checkoutCartPayload(updatedCart),
      });
    }

    const claimedCart = await CartRepo.claimCheckout(
      userId,
      cart._id,
      cart.revision,
      checkoutKey
    );
    if (!claimedCart) {
      return res.status(409).json({
        success: false,
        message: 'Your cart changed or another checkout is in progress. Review your cart and retry.',
      });
    }
    claimedCartId = claimedCart._id;
    claimedCartRevision = cart.revision;

    const latestProducts = await ProductRepo.model.find({ _id: { $in: productIds } });
    const latestProductMap = new Map(latestProducts.map((product) => [product._id.toString(), product]));
    const latePriceChanges = [];
    for (const cartItem of cart.products) {
      const productId = (cartItem.product?._id || cartItem.product).toString();
      const product = latestProductMap.get(productId);
      if (!product || product.isDeleted || !product.isVisible) {
        await CartRepo.releaseCheckout(userId, cart._id, checkoutKey);
        claimedCartId = null;
        return res.status(400).json({
          success: false,
          message: `Product ${productId} is no longer available.`,
        });
      }
      if (!Number.isInteger(cartItem.quantity) || cartItem.quantity < 1 || product.stock < cartItem.quantity) {
        await CartRepo.releaseCheckout(userId, cart._id, checkoutKey);
        claimedCartId = null;
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for product ${product.name}.`,
        });
      }
      if (product.price !== cartItem.price) {
        latePriceChanges.push({
          product: product._id,
          name: product.name,
          previousPrice: cartItem.price,
          currentPrice: product.price,
        });
      }
    }

    if (latePriceChanges.length > 0) {
      await CartRepo.releaseCheckout(userId, cart._id, checkoutKey);
      claimedCartId = null;
      await CartRepo.syncProductPrices(
        userId,
        Object.fromEntries(latestProducts.map((product) => [product._id.toString(), product])),
        checkoutKey
      );
      const updatedCart = await CartRepo.getCartByUserId(userId);
      return res.status(409).json({
        success: false,
        message: 'Some product prices changed. Review the updated prices and place the order again to confirm.',
        changedItems: latePriceChanges,
        cart: checkoutCartPayload(updatedCart),
      });
    }

    const newOrder = await OrderRepo.createOrder({
      userId,
      products: orderProducts,
      shippingAddress,
      shippingAddressSnapshot: address.address,
      phoneNumber,
      phoneNumberSnapshot: phone.number,
      idempotencyKey: checkoutKey,
      checkoutCartId: cart._id,
      checkoutCartRevision: cart.revision,
      canceledBy: null,
      rejectedBy: null,
    });
    orderPersisted = true;

    const completion = await CartRepo.completeCheckout(
      userId,
      cart._id,
      cart.revision,
      checkoutKey
    );
    const currentCart = await CartRepo.getCartByUserId(userId);

    res.status(201).json({
      success: true,
      message: completion.cleared
        ? 'Order created successfully.'
        : 'Order created successfully. Cart changes made during checkout were preserved.',
      order: newOrder,
      cart: checkoutCartPayload(currentCart),
      cartCleared: completion.cleared,
    });
  } catch (error) {
    if (error.code === 11000 && checkoutKey) {
      const duplicateOrder = await OrderRepo.findByCheckoutKey(req.user._id, checkoutKey)
        || (claimedCartId && Number.isInteger(claimedCartRevision)
          ? await OrderRepo.findByCheckoutCartRevision(req.user._id, claimedCartId, claimedCartRevision)
          : null);
      if (duplicateOrder) {
        orderPersisted = true;
        if (claimedCartId) {
          await CartRepo.completeCheckout(
            req.user._id,
            duplicateOrder.checkoutCartId,
            duplicateOrder.checkoutCartRevision,
            checkoutKey
          );
        }
        const cart = await CartRepo.getCartByUserId(req.user._id);
        if (
          !sameReference(duplicateOrder.shippingAddress, req.body?.shippingAddress)
          || !sameReference(duplicateOrder.phoneNumber, req.body?.phoneNumber)
        ) {
          return res.status(409).json({
            success: false,
            message: `This cart was already submitted as Order ${duplicateOrder._id}.`,
            order: duplicateOrder,
            cart: checkoutCartPayload(cart),
          });
        }
        return res.status(200).json({
          success: true,
          message: 'This checkout attempt was already completed.',
          order: duplicateOrder,
          cart: checkoutCartPayload(cart),
        });
      }
    }
    if (claimedCartId && !orderPersisted) {
      await CartRepo.releaseCheckout(req.user._id, claimedCartId, checkoutKey);
    }
    next(error);
  }
};

const getMyOrders = async (req, res, next) => {
  try {
    const { isValid, value } = validate(paginationSchema, req.query);
    const options = isValid ? value : { page: 1, limit: 10 };
    const { status } = req.query;

    const filter = status ? { status } : {};
    const result = await OrderRepo.getOrdersByUserId(req.user._id, { ...options, ...filter });

    res.status(200).json({
      success: true,
      data: result.data,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { isValid: idValid } = validate(objectId, orderId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const order = await OrderRepo.getOrderByIdWithDetails(orderId);
    if (!order || order.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (orderOwnerId(order).toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to view this order.',
      });
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};

const updateOrderItems = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { isValid: idValid } = validate(objectId, orderId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const { isValid, message, value } = validate(updateOrderItemsSchema, req.body);
    if (!isValid) return res.status(400).json({ success: false, message });
    const { products } = value;

    const order = await OrderRepo.getById(orderId);
    if (!order || order.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (orderOwnerId(order).toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to modify this order.',
      });
    }

    if (order.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: 'Order items can only be modified while in pending status.',
      });
    }

    const requestedQuantities = new Map(products.map((item) => [item.product.toLowerCase(), item.quantity]));
    const existingIds = order.products.map((item) => item.product.toString().toLowerCase());
    if (
      products.length !== order.products.length
      || new Set(products.map((item) => item.product)).size !== products.length
      || existingIds.some((id) => !requestedQuantities.has(id))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Only quantities for products already in this pending order can be changed.',
      });
    }

    const updatedItems = [];
    for (const item of order.products) {
      const productId = item.product.toString().toLowerCase();
      const quantity = requestedQuantities.get(productId);
      const product = await ProductRepo.getById(productId);
      if (!product || product.isDeleted || !product.isVisible) {
        return res.status(400).json({
          success: false,
          message: `Product ${productId} is not available.`,
        });
      }
      if (quantity > product.stock) {
        return res.status(400).json({
          success: false,
          message: `Only ${product.stock} units of ${product.name} are available.`,
        });
      }
      updatedItems.push({
        product: item.product,
        quantity,
        price: item.price,
        previousPrice: item.previousPrice,
        isPriceChanged: item.isPriceChanged,
        isChanged: item.isChanged,
      });
    }

    const updatedOrder = await OrderRepo.updatePendingOrderItems(orderId, req.user._id, updatedItems);
    if (!updatedOrder) {
      return res.status(400).json({
        success: false,
        message: 'Order items can only be modified while the order is pending.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order items updated successfully.',
      order: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

const cancelOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { isValid: idValid } = validate(objectId, orderId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const order = await OrderRepo.getById(orderId);
    if (!order || order.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (orderOwnerId(order).toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to cancel this order.',
      });
    }

    if (!['pending', 'prepared'].includes(order.status)) {
      return res.status(400).json({
        success: false,
        message: 'Orders can only be canceled while pending or prepared.',
      });
    }

    const canceledOrder = await OrderRepo.cancelOrder(orderId, 'user', req.user._id);
    if (!canceledOrder) {
      return res.status(400).json({
        success: false,
        message: 'Orders can only be canceled while pending or prepared.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order canceled successfully.',
      order: canceledOrder,
    });
  } catch (error) {
    next(error);
  }
};

const rejectOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { isValid: idValid } = validate(objectId, orderId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const order = await OrderRepo.getById(orderId);
    if (!order || order.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (orderOwnerId(order).toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to reject this order.',
      });
    }

    const rejectedOrder = await OrderRepo.rejectOrder(orderId);

    res.status(200).json({
      success: true,
      message: 'Order rejected successfully.',
      order: rejectedOrder,
    });
  } catch (error) {
    next(error);
  }
};

// Admin endpoints

const getAllOrders = async (req, res, next) => {
  try {
    const { isValid, value } = validate(paginationSchema, req.query);
    const options = isValid ? value : { page: 1, limit: 10 };
    const { status } = req.query;

    const filter = status ? { status } : {};
    const result = await OrderRepo.getAllOrders(filter, options);

    res.status(200).json({
      success: true,
      data: result.data,
      pagination: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getPendingOrders = async (req, res, next) => {
  try {
    const orders = await OrderRepo.getAllPendingOrders();

    res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (error) {
    next(error);
  }
};

const getOrderByIdAdmin = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { isValid: idValid } = validate(objectId, orderId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const order = await OrderRepo.getOrderByIdWithDetails(orderId);
    if (!order || order.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    next(error);
  }
};

const updateOrderStatus = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { isValid: idValid } = validate(objectId, orderId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const { isValid, message, value } = validate(updateOrderStatusSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const { status } = value;
    const order = await OrderRepo.getById(orderId);
    if (!order || order.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    const validTransitions = {
      pending: ['prepared', 'canceled'],
      prepared: ['shipped', 'canceled'],
      shipped: ['delivered', 'rejected'],
      delivered: ['refunded'],
      canceled: [],
      rejected: [],
      refunded: [],
    };

    const allowed = validTransitions[order.status] || [];
    if (!allowed.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from ${order.status} to ${status}.`,
      });
    }

    if (status === 'shipped') {
      // Validate stock availability for all items before changing status.
      for (const item of order.products) {
        const product = await ProductRepo.getById(item.product);
        if (!product || product.isDeleted) {
          return res.status(400).json({
            success: false,
            message: `Product ${item.product} is no longer available.`,
          });
        }
        if (product.stock <= 0 || product.stock < item.quantity) {
          return res.status(400).json({
            success: false,
            message: `Insufficient stock for product ${product.name}.`,
          });
        }
      }

      // Atomically transition the order from 'prepared' to 'shipped' only if it
      // is still in 'prepared'. This prevents concurrent requests from shipping
      // the same order twice (last write wins via $set, but the condition guard
      // ensures the status was 'prepared' at the moment of the update).
      const updatedOrder = await OrderRepo.model.findOneAndUpdate(
        { _id: orderId, status: 'prepared' },
        { $set: { status: 'shipped' } },
        { new: true }
      );

      if (!updatedOrder) {
        return res.status(400).json({
          success: false,
          message: 'Order could not be shipped. It may have already been updated by another request.',
        });
      }

      // Deduct stock for each item. deductStock only succeeds when current stock
      // is sufficient ($gte quantity), preventing overselling under concurrency.
      const failedItems = [];
      for (const item of updatedOrder.products) {
        const updatedProduct = await ProductRepo.deductStock(item.product, item.quantity);
        if (!updatedProduct) {
          failedItems.push(item.product);
        }
      }

      if (failedItems.length > 0) {
        // Stock became insufficient between the check and the deduction. Revert
        // the order back to 'prepared' so it is not shipped without reserved stock.
        await OrderRepo.model.findByIdAndUpdate(orderId, { status: 'prepared' });
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for product(s): ${failedItems.join(', ')} at shipping time.`,
        });
      }

      const finalOrder = await OrderRepo.getOrderByIdWithDetails(orderId);

      res.status(200).json({
        success: true,
        message: 'Order status updated successfully.',
        order: finalOrder,
      });
      return;
    }

    // Non-shipped transitions: update status directly without a transaction.
    const updatedOrder = await OrderRepo.updateOrderStatus(orderId, status, 'admin');

    res.status(200).json({
      success: true,
      message: 'Order status updated successfully.',
      order: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

const cancelOrderAdmin = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { isValid: idValid } = validate(objectId, orderId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const order = await OrderRepo.getById(orderId);
    if (!order || order.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    const canceledOrder = await OrderRepo.cancelOrder(orderId, 'admin');
    if (!canceledOrder) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel an order in ${order.status} status.`,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Order canceled successfully.',
      order: canceledOrder,
    });
  } catch (error) {
    next(error);
  }
};

const refundOrder = async (req, res, next) => {
  try {
    const { orderId } = req.params;
    const { isValid: idValid } = validate(objectId, orderId);
    if (!idValid) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID format.',
      });
    }

    const order = await OrderRepo.getById(orderId);
    if (!order || order.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({
        success: false,
        message: 'Only delivered orders can be refunded.',
      });
    }

    const refundedOrder = await OrderRepo.updateOrderStatus(orderId, 'refunded', 'admin');

    res.status(200).json({
      success: true,
      message: 'Order refunded successfully.',
      order: refundedOrder,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  updateOrderItems,
  cancelOrder,
  rejectOrder,
  getAllOrders,
  getPendingOrders,
  getOrderByIdAdmin,
  updateOrderStatus,
  cancelOrderAdmin,
  refundOrder,
};
