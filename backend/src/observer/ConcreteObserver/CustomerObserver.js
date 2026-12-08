const OrderObserver = require('../Observer/OrderObserver');

class CustomerObserver extends OrderObserver {
  update(message) {
    console.log(`[CUSTOMER] ${message}`);
  }
}

module.exports = CustomerObserver;
