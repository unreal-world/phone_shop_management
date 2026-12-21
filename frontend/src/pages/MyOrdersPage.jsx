import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Alert from '../components/Alert';
import OrderStatusBadge from '../components/OrderStatusBadge';
import orderApi from '../api/orderApi';
import { formatDate, formatVND, getImageUrl, getErrorMessage } from '../utils/format';

const formatAddress = (addr) => {
  if (!addr) return '';
  return [addr.houseNumber, addr.street, addr.ward, addr.city].filter(Boolean).join(', ');
};

export default function MyOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadOrders = async () => {
      setLoading(true);
      try {
        const res = await orderApi.getMyOrders();
        if (active) {
          setOrders(res.data?.data || []);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Không thể tải danh sách đơn hàng.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    loadOrders();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="app-shell">
      <Header />

      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Đơn hàng của tôi</h1>
            <p className="page-subtitle">Theo dõi lịch sử mua hàng và trạng thái giao nhận</p>
          </div>
          <Link to="/" className="back-link">
            ← Quay lại trang chủ
          </Link>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Đang tải danh sách đơn hàng...</span>
          </div>
        ) : orders.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">
              <svg
                width="26"
                height="26"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
            </div>
            <h3>Bạn chưa có đơn hàng nào</h3>
            <p>Khám phá các mẫu điện thoại mới nhất và đặt đơn hàng đầu tiên ngay hôm nay.</p>
            <Link to="/" className="btn btn-primary">
              Bắt đầu mua sắm ngay
            </Link>
          </div>
        ) : (
          <div className="orders-card">
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Hình ảnh</th>
                    <th>Sản phẩm</th>
                    <th>Giá trị đơn hàng</th>
                    <th>Ngày đặt</th>
                    <th>Người nhận</th>
                    <th>SĐT</th>
                    <th>Địa chỉ</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td>
                        <div className="order-thumbs">
                          {(order.items || []).map((item, idx) =>
                            item.product?.image ? (
                              <img
                                key={item._id || idx}
                                src={getImageUrl(item.product.image)}
                                alt={item.product.productName || 'Sản phẩm'}
                                className="order-thumb-img"
                              />
                            ) : null
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="order-products-list">
                          {(order.items || []).map((item, idx) => (
                            <div key={item._id || idx} className="order-product-line">
                              {item.product?.productName || 'Sản phẩm'}
                              <span className="order-product-qty">×{item.quantity}</span>
                            </div>
                          ))}
                        </div>
                      </td>
                      <td>
                        <div className="order-pricing">
                          {order.discount > 0 ? (
                            <>
                              <span className="order-price-raw">{formatVND(order.rawTotal)}</span>
                              <span className="order-price-discount">
                                Giảm -{formatVND(order.discount)}
                              </span>
                              <span className="order-price-final">
                                {formatVND(order.finalTotal)}
                              </span>
                            </>
                          ) : (
                            <span className="order-price-final">
                              {formatVND(order.finalTotal > 0 ? order.finalTotal : order.rawTotal)}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="order-date-cell">{formatDate(order.orderDate)}</td>
                      <td>{order.receiver}</td>
                      <td>{order.phoneNumber}</td>
                      <td className="order-address-cell">{formatAddress(order.address)}</td>
                      <td>
                        <OrderStatusBadge status={order.orderStatus} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
