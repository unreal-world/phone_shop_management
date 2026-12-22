const OrderObserver = require('../Observer/OrderObserver');
const notificationService = require('../../services/notification.service');

class CustomerObserver extends OrderObserver {
  update(message, context = null) {
    console.log(`[CUSTOMER] ${message}`);

    if (context && context.userId) {
      notificationService
        .createNotification({
          userId: context.userId,
          orderId: context.orderId || null,
          title: context.title || 'Thông báo đơn hàng',
          message: context.customerMessage || message,
          type: context.type || 'SYSTEM',
        })
        .catch((err) => {
          console.error('[CUSTOMER OBSERVER ERROR]', err.message);
        });
    }
  }
}

module.exports = CustomerObserver;
