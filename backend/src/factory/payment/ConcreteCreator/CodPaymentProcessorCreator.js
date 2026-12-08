const PaymentProcessorCreator = require('../Creator/PaymentProcessorCreator');
const CodPaymentProcessor = require('../ConcreteProduct/CodPaymentProcessor');

class CodPaymentProcessorCreator extends PaymentProcessorCreator {
  createPaymentProcessor() {
    return new CodPaymentProcessor();
  }
}

module.exports = CodPaymentProcessorCreator;
