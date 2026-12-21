import { getOrderStatusLabel } from '../constants/orderStatus';

export default function OrderStatusBadge({ status }) {
  return (
    <span className={`status-badge status-badge--${status}`}>
      {getOrderStatusLabel(status)}
    </span>
  );
}
