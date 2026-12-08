const PaymentProcessor = require('../Product/PaymentProcessor');

const formatAmount = (amount) => Math.round(Number(amount) || 0).toLocaleString('en-US');

class MomoPaymentProcessor extends PaymentProcessor {
  processPayment(order, amount) {
    return `Đã xác thực thanh toán trực tuyến ${formatAmount(amount)} VNĐ qua ví điện tử MoMo.`;
  }
}

module.exports = MomoPaymentProcessor;
