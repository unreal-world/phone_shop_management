const DiscountStrategy = require('./DiscountStrategy');

class PercentageDiscountStrategy extends DiscountStrategy {
  constructor(discountPercent) {
    super();
    if (discountPercent < 0 || discountPercent > 100) {
      throw new Error('Phần trăm giảm giá phải từ 0 đến 100.');
    }
    this.discountPercent = discountPercent;
  }

  applyDiscount(originalTotal) {
    return originalTotal * (1 - this.discountPercent / 100.0);
  }

  getDescription() {
    return `Giảm ${Math.trunc(this.discountPercent)}% trên tổng đơn hàng`;
  }
}

module.exports = PercentageDiscountStrategy;
