import { getOrderStatusLabel } from '../constants/orderStatus';

export default function OrderStatusBadge({ status }) {
  return <span className={`status-${status}`}>{getOrderStatusLabel(status)}</span>;
}
