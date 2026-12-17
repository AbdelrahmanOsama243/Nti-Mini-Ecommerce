const { Order } = require('../Models/index');
const BaseRepo = require('./Base.repo.js');

class OrderRepo extends BaseRepo {
  constructor() {
    super(Order);
  }

  async createOrder(orderData) {
    return this.create({
      ...orderData,
      status: 'pending',
    });
  }

  async findByCheckoutKey(userId, idempotencyKey) {
    return this.model
      .findOne({ userId, idempotencyKey, isDeleted: false })
      .select('+idempotencyKey +checkoutCartId +checkoutCartRevision');
  }

  async findByCheckoutCartRevision(userId, cartId, revision) {
    return this.model
      .findOne({ userId, checkoutCartId: cartId, checkoutCartRevision: revision, isDeleted: false })
      .select('+idempotencyKey +checkoutCartId +checkoutCartRevision');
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
        .populate('products.product', 'name images price')
        .populate('shippingAddress', 'address')
        .populate('phoneNumber', 'number'),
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

  async snapshotAddressBeforeChange(addressId, address) {
    return this.model.updateMany(
      {
        shippingAddress: addressId,
        $or: [
          { shippingAddressSnapshot: { $exists: false } },
          { shippingAddressSnapshot: null },
          { shippingAddressSnapshot: '' },
        ],
      },
      { $set: { shippingAddressSnapshot: address } }
    );
  }

  async snapshotPhoneBeforeChange(phoneNumberId, number) {
    return this.model.updateMany(
      {
        phoneNumber: phoneNumberId,
        $or: [
          { phoneNumberSnapshot: { $exists: false } },
          { phoneNumberSnapshot: null },
          { phoneNumberSnapshot: '' },
        ],
      },
      { $set: { phoneNumberSnapshot: number } }
    );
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

  async getAllPendingOrders() {
    return this.model
      .find({ status: 'pending', isDeleted: false })
      .select('_id userId products shippingAddress shippingAddressSnapshot phoneNumber phoneNumberSnapshot status createdAt updatedAt')
      .sort({ createdAt: 1, _id: 1 })
      .populate('userId', 'name email')
      .populate('products.product', 'name slug images')
      .populate('shippingAddress', 'address')
      .populate('phoneNumber', 'number');
  }

  async updateOrderStatus(orderId, nextStatus, actor = null, session = null) {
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

    const opts = session ? { session } : {};
    return order.save(opts);
  }

  async cancelOrder(orderId, actor = 'user', userId) {
    const filter = { _id: orderId, isDeleted: false };
    if (actor === 'user') {
      filter.userId = userId;
      filter.status = { $in: ['pending', 'prepared'] };
    } else {
      filter.status = { $nin: ['delivered', 'canceled', 'rejected'] };
    }

    return this.model.findOneAndUpdate(
      filter,
      { $set: { status: 'canceled', canceledBy: actor } },
      { new: true, runValidators: true }
    );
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

  async updatePendingOrderItems(orderId, userId, products) {
    return this.model.findOneAndUpdate(
      { _id: orderId, userId, isDeleted: false, status: 'pending' },
      { $set: { products } },
      { new: true, runValidators: true }
    );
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
