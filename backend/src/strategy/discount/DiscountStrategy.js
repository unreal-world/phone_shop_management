class DiscountStrategy {
  // eslint-disable-next-line no-unused-vars
  applyDiscount(originalTotal) {
    throw new Error('Not implemented: applyDiscount()');
  }

  getDescription() {
    throw new Error('Not implemented: getDescription()');
  }
}

module.exports = DiscountStrategy;
