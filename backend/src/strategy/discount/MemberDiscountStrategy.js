const DiscountStrategy = require('./DiscountStrategy');

const MEMBER_DISCOUNT_PERCENT = 5.0;

class MemberDiscountStrategy extends DiscountStrategy {
  applyDiscount(originalTotal) {
    return originalTotal * (1 - MEMBER_DISCOUNT_PERCENT / 100.0);
  }

  getDescription() {
    return `Ưu đãi thành viên: Giảm ${Math.trunc(MEMBER_DISCOUNT_PERCENT)}%`;
  }
}

module.exports = MemberDiscountStrategy;
