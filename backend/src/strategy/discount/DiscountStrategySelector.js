const PercentageDiscountStrategy = require('./PercentageDiscountStrategy');
const FixedAmountDiscountStrategy = require('./FixedAmountDiscountStrategy');
const NoDiscountStrategy = require('./NoDiscountStrategy');

class DiscountStrategySelector {
  // eslint-disable-next-line no-unused-vars
  static select(discountCode, user) {
    // Chỉ áp dụng giảm giá khi người dùng nhập mã voucher hợp lệ
    if (discountCode && typeof discountCode === 'string' && discountCode.trim().length > 0) {
      switch (discountCode.trim().toUpperCase()) {
        case 'SALE10':
          return new PercentageDiscountStrategy(10.0);
        case 'SALE20':
          return new PercentageDiscountStrategy(20.0);
        case 'GIAM200K':
          return new FixedAmountDiscountStrategy(200000.0);
        case 'GIAM500K':
          return new FixedAmountDiscountStrategy(500000.0);
        default:
          return new NoDiscountStrategy();
      }
    }

    // Mặc định: Không giảm giá
    return new NoDiscountStrategy();
  }
}

module.exports = DiscountStrategySelector;
