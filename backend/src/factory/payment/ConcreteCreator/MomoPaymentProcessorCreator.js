const PaymentProcessorCreator = require('../Creator/PaymentProcessorCreator');
const MomoPaymentProcessor = require('../ConcreteProduct/MomoPaymentProcessor');

class MomoPaymentProcessorCreator extends PaymentProcessorCreator {
  createPaymentProcessor() {
    return new MomoPaymentProcessor();
  }
}

module.exports = MomoPaymentProcessorCreator;
