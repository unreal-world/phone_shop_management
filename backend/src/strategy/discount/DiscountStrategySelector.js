const PercentageDiscountStrategy = require('./PercentageDiscountStrategy');
const FixedAmountDiscountStrategy = require('./FixedAmountDiscountStrategy');
const MemberDiscountStrategy = require('./MemberDiscountStrategy');
const NoDiscountStrategy = require('./NoDiscountStrategy');

class DiscountStrategySelector {
  static select(discountCode, user) {
    // Ưu tiên 1: Mã giảm giá do người dùng nhập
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
          // Mã không hợp lệ -> tiếp tục kiểm tra ưu đãi thành viên
          break;
      }
    }

    // Ưu tiên 2: Ưu đãi thành viên tự động (role CUSTOMER)
    if (user && user.role === 'CUSTOMER') {
      return new MemberDiscountStrategy();
    }

    // Mặc định: Không giảm giá
    return new NoDiscountStrategy();
  }
}

module.exports = DiscountStrategySelector;
