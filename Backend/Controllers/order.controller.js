const { OrderRepo, CartRepo, ProductRepo, UserRepo, AddressRepo, PhoneNumberRepo } = require('../Repos');
const { validate, createOrderSchema, updateOrderStatusSchema, objectId, paginationSchema } = require('../Utilities/validations');

const createOrder = async (req, res, next) => {
  try {
    const { isValid, message, value } = validate(createOrderSchema, req.body);
    if (!isValid) {
      return res.status(400).json({
        success: false,
        message,
      });
    }

    const { shippingAddress, phoneNumber } = value;
    const userId = req.user._id;

    const user = await UserRepo.getById(userId);
    if (!user || user.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    if (!user.addresses.includes(shippingAddress)) {
      return res.status(403).json({
        success: false,
        message: 'Invalid shipping address.',
      });
    }

    if (!user.phoneNumbers.includes(phoneNumber)) {
      return res.status(403).json({
        success: false,
        message: 'Invalid phone number.',
      });
    }

    const address = await AddressRepo.getById(shippingAddress);
    if (!address || address.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Shipping address not found.',
      });
    }

    const phone = await PhoneNumberRepo.getById(phoneNumber);
    if (!phone || phone.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Phone number not found.',
      });
    }

    const cart = await CartRepo.getCartByUserId(userId);
    if (!cart || cart.isDeleted || cart.products.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cart is empty.',
      });
    }

    const orderProducts = [];
    for (const cartItem of cart.products) {
      const product = await ProductRepo.getById(cartItem.product._id || cartItem.product);
      if (!product || product.isDeleted || !product.isVisible) {
        return res.status(400).json({
          success: false,
          message: `Product ${cartItem.product} is no longer available.`,
        });
      }

      if (product.stock <= 0 || product.stock < cartItem.quantity) {
        return res.status(400).json({
          success: false,
          message: `Insufficient stock for product ${product.name}.`,
        });
      }

      orderProducts.push({
        product: product._id,
        quantity: cartItem.quantity,
        price: product.price,
        previousPrice: null,
        isPriceChanged: false,
        isChanged: false,
      });
    }

    const newOrder = await OrderRepo.create({
      userId,
      products: orderProducts,
      shippingAddress,
      phoneNumber,
      status: 'pending',
      canceledBy: null,
      rejectedBy: null,
    });

    await CartRepo.clearCart(userId);

    res.status(201).json({
      success: true,
      message: 'Order created successfully.',
      order: newOrder,
    });
  } catch (error) {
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

    if (order.userId.toString() !== req.user._id.toString()) {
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

    const { products } = req.body;
    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Products must be a non-empty array.',
      });
    }

    const order = await OrderRepo.getById(orderId);
    if (!order || order.isDeleted) {
      return res.status(404).json({
        success: false,
        message: 'Order not found.',
      });
    }

    if (order.userId.toString() !== req.user._id.toString()) {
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

    for (const item of products) {
      const product = await ProductRepo.getById(item.product);
      if (!product || product.isDeleted || !product.isVisible) {
        return res.status(400).json({
          success: false,
          message: `Product ${item.product} is not available.`,
        });
      }
    }

    const updatedOrder = await OrderRepo.updatePendingOrderItems(orderId, products);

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

    if (order.userId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You do not have permission to cancel this order.',
      });
    }

    const canceledOrder = await OrderRepo.cancelOrder(orderId, 'user');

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

    if (order.userId.toString() !== req.user._id.toString()) {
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

    const updatedOrder = await OrderRepo.updateOrderStatus(orderId, status, 'admin');

    if (status === 'shipped') {
      for (const item of updatedOrder.products) {
        await ProductRepo.updateStock(item.product, -item.quantity);
      }
    }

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
  getOrderByIdAdmin,
  updateOrderStatus,
  cancelOrderAdmin,
  refundOrder,
};
