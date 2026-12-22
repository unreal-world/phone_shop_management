const OrderObserver = require('../Observer/OrderObserver');

class StaffObserver extends OrderObserver {
  update(message) {
    console.log(`[STAFF] ${message}`);
  }
}

module.exports = StaffObserver;
