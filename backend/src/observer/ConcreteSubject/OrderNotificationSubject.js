const OrderSubject = require('../Subject/OrderSubject');

class OrderNotificationSubject extends OrderSubject {
  constructor() {
    super();
    this.observers = [];
  }

  addObserver(observer) {
    this.observers.push(observer);
  }

  removeObserver(observer) {
    this.observers = this.observers.filter((obs) => obs !== observer);
  }

  notifyObservers(message) {
    for (const observer of this.observers) {
      observer.update(message);
    }
  }
}

module.exports = OrderNotificationSubject;
