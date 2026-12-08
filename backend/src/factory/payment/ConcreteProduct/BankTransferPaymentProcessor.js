const PaymentProcessor = require('../Product/PaymentProcessor');

const formatAmount = (amount) => Math.round(Number(amount) || 0).toLocaleString('en-US');

class BankTransferPaymentProcessor extends PaymentProcessor {
  processPayment(order, amount) {
    const orderId = order._id ? order._id.toString() : order.orderID;
    return `Vui lòng chuyển khoản ${formatAmount(amount)} VNĐ qua Techcombank STK: 123456789 (PhoneStore) với nội dung: thanh toan ${orderId}`;
  }
}

module.exports = BankTransferPaymentProcessor;
