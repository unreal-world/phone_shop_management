const PaymentProcessor = require('../Product/PaymentProcessor');

const formatAmount = (amount) => Math.round(Number(amount) || 0).toLocaleString('en-US');

class CodPaymentProcessor extends PaymentProcessor {
  processPayment(order, amount) {
    return `Quý khách vui lòng thanh toán số tiền ${formatAmount(amount)} VNĐ cho shipper khi nhận hàng.`;
  }
}

module.exports = CodPaymentProcessor;
