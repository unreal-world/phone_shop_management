const PaymentProcessorCreator = require('../Creator/PaymentProcessorCreator');
const BankTransferPaymentProcessor = require('../ConcreteProduct/BankTransferPaymentProcessor');

class BankTransferPaymentProcessorCreator extends PaymentProcessorCreator {
  createPaymentProcessor() {
    return new BankTransferPaymentProcessor();
  }
}

module.exports = BankTransferPaymentProcessorCreator;
