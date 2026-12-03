const { Order } = require('../Models/index');
const BaseRepo = require('./Base.repo.js');

class OrderRepo extends BaseRepo {
  constructor() {
    super(Order);
  }

  async createOrder(orderData) {
    const subtotal = orderData.products.reduce(
      (sum, item) => sum + (item.quantity * item.price),
      0
    );
    const shippingFee = orderData.shippingFee || 0;
    const total = subtotal + shippingFee;

    return this.create({
      ...orderData,
      subtotal,
      shippingFee,
      total,
      Total: total,
      status: 'pending',
    });
  }

  async getOrderByIdWithDetails(orderId) {
    return this.model
      .findOne({ _id: orderId, isDeleted: false })
      .populate('userId', 'name email')
      .populate('products.product', 'name slug price stock images')
      .populate('shippingAddress')
      .populate('phoneNumber');
  }

  async getOrdersByUserId(userId, options = {}) {
    const page = parseInt(options.page) || 1;
    const limit = parseInt(options.limit) || 10;
    const skip = (page - 1) * limit;

    const filter = { userId, isDeleted: false };
    if (options.status) {
      filter.status = options.status;
    }

    const [data, total] = await Promise.all([
      this.model
        .find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('products.product', 'name images price'),
      this.model.countDocuments(filter),
    ]);

    return {
      data,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      total,
    };
  }

  async getAllOrders(filter = {}, options = {}) {
    const page = parseInt(options.page) || 1;
    const limit = parseInt(options.limit) || 10;
    const skip = (page - 1) * limit;

    const baseFilter = {
      ...filter,
      isDeleted: filter.isDeleted !== undefined ? filter.isDeleted : false,
    };

    const [data, total] = await Promise.all([
      this.model
        .find(baseFilter)
        .sort(options.sort || { createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate('userId', 'name email')
        .populate('shippingAddress')
        .populate('phoneNumber'),
      this.model.countDocuments(baseFilter),
    ]);

    return {
      data,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      total,
    };
  }

  async updateOrderStatus(orderId, nextStatus, actor = null) {
    const order = await this.getById(orderId);
    if (!order) throw new Error('Order not found');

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
    if (!allowed.includes(nextStatus)) {
      throw new Error(`Invalid status transition from ${order.status} to ${nextStatus}`);
    }

    order.status = nextStatus;

    if (nextStatus === 'canceled' && actor) {
      order.canceledBy = actor;
    }
    if (nextStatus === 'rejected') {
      order.rejectedBy = 'user';
    }

    return order.save();
  }

  async cancelOrder(orderId, actor = 'user') {
    const order = await this.getById(orderId);
    if (!order) throw new Error('Order not found');

    if (actor === 'user' && !['pending', 'prepared'].includes(order.status)) {
      throw new Error('Customers can only cancel orders in pending or prepared status');
    }

    if (actor === 'admin' && ['delivered', 'canceled', 'rejected'].includes(order.status)) {
      throw new Error(`Cannot cancel an order in ${order.status} status`);
    }

    order.status = 'canceled';
    order.canceledBy = actor;
    return order.save();
  }

  async rejectOrder(orderId) {
    const order = await this.getById(orderId);
    if (!order) throw new Error('Order not found');

    if (order.status !== 'shipped') {
      throw new Error('Orders can only be rejected upon delivery (from shipped status)');
    }

    order.status = 'rejected';
    order.rejectedBy = 'user';
    return order.save();
  }

  async updatePendingOrderItems(orderId, products) {
    const order = await this.getById(orderId);
    if (!order) throw new Error('Order not found');

    if (order.status !== 'pending') {
      throw new Error('Order items can only be modified while in pending status');
    }

    const subtotal = products.reduce(
      (sum, item) => sum + (item.quantity * item.price),
      0
    );
    const shippingFee = order.shippingFee || 0;
    const total = subtotal + shippingFee;

    order.products = products;
    order.subtotal = subtotal;
    order.total = total;
    order.Total = total;

    return order.save();
  }

  async updateShippingFee(orderId, shippingFee) {
    const order = await this.getById(orderId);
    if (!order) throw new Error('Order not found');

    if (order.status !== 'pending') {
      throw new Error('Shipping fee can only be modified while order is pending');
    }

    order.shippingFee = shippingFee;
    const subtotal = order.subtotal || order.products.reduce(
      (sum, item) => sum + (item.quantity * item.price),
      0
    );
    order.subtotal = subtotal;
    order.total = subtotal + shippingFee;
    order.Total = order.total;

    return order.save();
  }

  async syncPendingOrderPrices(orderId, latestProductsMap) {
    const order = await this.getById(orderId);
    if (!order || order.status !== 'pending') return order;

    let hasChanges = false;

    order.products.forEach((item) => {
      const prodId = item.product.toString();
      const currentProduct = latestProductsMap[prodId];

      if (currentProduct && currentProduct.price !== item.price) {
        item.previousPrice = item.price;
        item.price = currentProduct.price;
        item.isPriceChanged = true;
        item.isChanged = true;
        hasChanges = true;
      }
    });

    if (hasChanges) {
      const subtotal = order.products.reduce(
        (sum, item) => sum + (item.quantity * item.price),
        0
      );
      order.subtotal = subtotal;
      order.total = subtotal + (order.shippingFee || 0);
      order.Total = order.total;
      await order.save();
    }

    return order;
  }

  async hasDeliveredOrder(userId) {
    const deliveredCount = await this.model.countDocuments({
      userId,
      status: 'delivered',
      isDeleted: false,
    });
    return deliveredCount > 0;
  }
}

module.exports = new OrderRepo();
