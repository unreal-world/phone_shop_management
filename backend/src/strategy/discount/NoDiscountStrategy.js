const DiscountStrategy = require('./DiscountStrategy');

class NoDiscountStrategy extends DiscountStrategy {
  applyDiscount(originalTotal) {
    return originalTotal;
  }

  getDescription() {
    return 'Không áp dụng mã giảm giá';
  }
}

module.exports = NoDiscountStrategy;
