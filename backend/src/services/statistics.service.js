const Order = require('../models/Order');
const Product = require('../models/Product');

const getStatistics = async () => {
  const [statusStats, productAgg] = await Promise.all([
    Order.aggregate([
      {
        $project: {
          orderStatus: 1,
          itemsTotal: { $sum: '$items.totalPrice' },
        },
      },
      {
        $group: {
          _id: '$orderStatus',
          count: { $sum: 1 },
          revenue: { $sum: '$itemsTotal' },
        },
      },
    ]),
    Product.aggregate([
      {
        $group: {
          _id: null,
          totalProductsStock: { $sum: '$stockQuantity' },
          totalProductTypes: { $sum: 1 },
        },
      },
    ]),
  ]);

  const byStatus = {
    PROCESSING: { count: 0, revenue: 0 },
    DELIVERING: { count: 0, revenue: 0 },
    DELIVERED: { count: 0, revenue: 0 },
    CANCELLED: { count: 0, revenue: 0 },
  };

  for (const row of statusStats) {
    if (byStatus[row._id]) {
      byStatus[row._id] = {
        count: row.count || 0,
        revenue: row.revenue || 0,
      };
    }
  }

  const totalOrders =
    byStatus.PROCESSING.count +
    byStatus.DELIVERING.count +
    byStatus.DELIVERED.count +
    byStatus.CANCELLED.count;

  // Giữ đúng công thức SQL cũ: tổng OrderDetail.totalPrice của các đơn không bị hủy
  const totalRevenue =
    byStatus.PROCESSING.revenue +
    byStatus.DELIVERING.revenue +
    byStatus.DELIVERED.revenue;

  const productSummary = productAgg[0] || {
    totalProductsStock: 0,
    totalProductTypes: 0,
  };

  return {
    totalOrders,
    totalRevenue,
    totalProductsStock: productSummary.totalProductsStock,
    totalProductTypes: productSummary.totalProductTypes,
    processingCount: byStatus.PROCESSING.count,
    deliveringCount: byStatus.DELIVERING.count,
    deliveredCount: byStatus.DELIVERED.count,
    cancelledCount: byStatus.CANCELLED.count,
    processingRevenue: byStatus.PROCESSING.revenue,
    deliveringRevenue: byStatus.DELIVERING.revenue,
    deliveredRevenue: byStatus.DELIVERED.revenue,
    cancelledRevenue: byStatus.CANCELLED.revenue,
  };
};

module.exports = {
  getStatistics,
};
