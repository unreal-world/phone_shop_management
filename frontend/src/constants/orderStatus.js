export const ORDER_STATUS_LIST = ['PROCESSING', 'DELIVERING', 'DELIVERED', 'CANCELLED'];

export const ORDER_STATUS_LABELS = {
  PROCESSING: 'Đang xử lý',
  DELIVERING: 'Đang giao hàng',
  DELIVERED: 'Đã giao hàng',
  CANCELLED: 'Đã hủy',
};

export const getOrderStatusLabel = (status) => ORDER_STATUS_LABELS[status] || status;
