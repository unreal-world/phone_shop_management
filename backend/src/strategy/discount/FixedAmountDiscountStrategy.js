const DiscountStrategy = require('./DiscountStrategy');

class FixedAmountDiscountStrategy extends DiscountStrategy {
  constructor(discountAmount) {
    super();
    if (discountAmount < 0) {
      throw new Error('Số tiền giảm không được âm.');
    }
    this.discountAmount = discountAmount;
  }

  applyDiscount(originalTotal) {
    return Math.max(0, originalTotal - this.discountAmount);
  }

  getDescription() {
    const formatted = Math.round(this.discountAmount).toLocaleString('en-US');
    return `Giảm ${formatted}đ trên đơn hàng`;
  }
}

module.exports = FixedAmountDiscountStrategy;
