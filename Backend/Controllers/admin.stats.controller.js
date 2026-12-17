const { ProductRepo, OrderRepo, UserRepo, ReviewRepo } = require('../Repos');

const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalProducts,
      visibleProducts,
      hiddenProducts,
      lowStockProducts,
      totalOrders,
      pendingOrders,
      preparedOrders,
      shippedOrders,
      deliveredOrders,
      canceledOrders,
      rejectedOrders,
      refundedOrders,
      totalCustomers,
      totalReviews,
      hiddenReviews,
    ] = await Promise.all([
      ProductRepo.model.countDocuments({ isDeleted: false }),
      ProductRepo.model.countDocuments({ isDeleted: false, isVisible: true }),
      ProductRepo.model.countDocuments({ isDeleted: false, isVisible: false }),
      ProductRepo.model.countDocuments({ isDeleted: false, stock: { $lte: 3 } }),
      OrderRepo.model.countDocuments({ isDeleted: false }),
      OrderRepo.model.countDocuments({ isDeleted: false, status: 'pending' }),
      OrderRepo.model.countDocuments({ isDeleted: false, status: 'prepared' }),
      OrderRepo.model.countDocuments({ isDeleted: false, status: 'shipped' }),
      OrderRepo.model.countDocuments({ isDeleted: false, status: 'delivered' }),
      OrderRepo.model.countDocuments({ isDeleted: false, status: 'canceled' }),
      OrderRepo.model.countDocuments({ isDeleted: false, status: 'rejected' }),
      OrderRepo.model.countDocuments({ isDeleted: false, status: 'refunded' }),
      UserRepo.model.countDocuments({ isDeleted: false, role: 'customer' }),
      ReviewRepo.model.countDocuments({ isDeleted: false }),
      ReviewRepo.model.countDocuments({ isDeleted: false, isVisible: false }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        products: {
          total: totalProducts,
          visible: visibleProducts,
          hidden: hiddenProducts,
          lowStock: lowStockProducts,
        },
        orders: {
          total: totalOrders,
          pending: pendingOrders,
          prepared: preparedOrders,
          shipped: shippedOrders,
          delivered: deliveredOrders,
          canceled: canceledOrders,
          rejected: rejectedOrders,
          refunded: refundedOrders,
        },
        customers: {
          total: totalCustomers,
        },
        reviews: {
          total: totalReviews,
          hidden: hiddenReviews,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAdminStats,
};
