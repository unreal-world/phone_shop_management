const CodPaymentProcessorCreator = require('./ConcreteCreator/CodPaymentProcessorCreator');
const BankTransferPaymentProcessorCreator = require('./ConcreteCreator/BankTransferPaymentProcessorCreator');
const MomoPaymentProcessorCreator = require('./ConcreteCreator/MomoPaymentProcessorCreator');

class PaymentProcessorFactory {
  static getCreator(paymentMethod) {
    if (!paymentMethod || typeof paymentMethod !== 'string') {
      throw new Error('Phương thức thanh toán không hợp lệ.');
    }

    switch (paymentMethod.trim().toUpperCase()) {
      case 'COD':
        return new CodPaymentProcessorCreator();
      case 'BANK_TRANSFER':
        return new BankTransferPaymentProcessorCreator();
      case 'MOMO':
        return new MomoPaymentProcessorCreator();
      default:
        throw new Error(`Không hỗ trợ phương thức thanh toán: ${paymentMethod}`);
    }
  }
}

module.exports = PaymentProcessorFactory;
