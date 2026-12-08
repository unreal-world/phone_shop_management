const OrderObserver = require('../Observer/OrderObserver');

class AdminObserver extends OrderObserver {
  update(message) {
    console.log(`[ADMIN] ${message}`);
  }
}

module.exports = AdminObserver;
