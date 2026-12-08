import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Alert from '../components/Alert';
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
    <div className="store-page orders-page">
      <h2>Đơn hàng của tôi</h2>

      <div style={{ marginBottom: '20px' }}>
        <Link to="/" style={{ textDecoration: 'none', color: '#007bff', fontWeight: 'bold' }}>
          ← Quay lại trang chủ
        </Link>
      </div>

      <Alert type="error" message={error} />

      {loading ? (
        <p style={{ textAlign: 'center', color: '#666' }}>Đang tải đơn hàng...</p>
      ) : orders.length === 0 ? (
        <div className="empty-orders">
          <p>Bạn chưa có đơn hàng nào.</p>
          <Link to="/" style={{ color: '#007bff' }}>
            Bắt đầu mua sắm ngay
          </Link>
        </div>
      ) : (
        <table>
          <thead>
            <tr>
              <th style={{ width: '80px' }}>Hình ảnh sản phẩm</th>
              <th style={{ width: '250px' }}>Tên sản phẩm</th>
              <th style={{ width: '200px' }}>Giá trị đơn hàng</th>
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
                  <div className="order-product-images">
                    {(order.items || []).map((item, idx) =>
                      item.product?.image ? (
                        <img
                          key={item._id || idx}
                          src={getImageUrl(item.product.image)}
                          alt={item.product.productName || 'Sản phẩm'}
                          style={{
                            width: '35px',
                            height: '35px',
                            objectFit: 'cover',
                            borderRadius: '4px',
                            border: '1px solid #ddd',
                          }}
                        />
                      ) : null
                    )}
                  </div>
                </td>
                <td style={{ textAlign: 'left', padding: '10px 15px' }}>
                  {(order.items || []).map((item, idx) => (
                    <div
                      key={item._id || idx}
                      style={{ marginBottom: '4px', fontSize: '0.95em', color: '#333' }}
                    >
                      {item.product?.productName || 'Sản phẩm'} (x{item.quantity})
                    </div>
                  ))}
                </td>
                <td style={{ fontWeight: 'bold', lineHeight: 1.5, textAlign: 'left', padding: '10px 15px' }}>
                  {order.discount > 0 ? (
                    <>
                      <div style={{ fontSize: '0.85em', color: '#777', fontWeight: 'normal' }}>
                        Giá gốc:{' '}
                        <span style={{ textDecoration: 'line-through' }}>
                          {formatVND(order.rawTotal)}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.85em', color: '#28a745', fontWeight: 'normal' }}>
                        Giảm giá: -{formatVND(order.discount)}
                      </div>
                      <div style={{ color: '#e44d26', marginTop: '3px' }}>
                        Tổng: {formatVND(order.finalTotal)}
                      </div>
                    </>
                  ) : (
                    <div style={{ color: '#e44d26', textAlign: 'center' }}>
                      {formatVND(order.finalTotal > 0 ? order.finalTotal : order.rawTotal)}
                    </div>
                  )}
                </td>
                <td>{formatDate(order.orderDate)}</td>
                <td>{order.receiver}</td>
                <td>{order.phoneNumber}</td>
                <td>{formatAddress(order.address)}</td>
                <td className={`status-${order.orderStatus}`}>{order.orderStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
