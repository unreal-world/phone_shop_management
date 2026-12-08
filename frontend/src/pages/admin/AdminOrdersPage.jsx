import { useEffect, useMemo, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Alert from '../../components/Alert';
import orderApi from '../../api/orderApi';
import { ORDER_STATUS_LIST } from '../../constants/orderStatus';
import { formatDate, formatVND, getImageUrl, getErrorMessage } from '../../utils/format';

const formatAddress = (addr) => {
  if (!addr) return '';
  return [addr.houseNumber, addr.street, addr.ward, addr.city].filter(Boolean).join(', ');
};

export default function AdminOrdersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const keywordParam = searchParams.get('keyword') || '';
  const sortParam = searchParams.get('sort') || '';

  const [keywordInput, setKeywordInput] = useState(keywordParam);
  const [orders, setOrders] = useState([]);
  const [statusDrafts, setStatusDrafts] = useState({});
  const [loading, setLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setKeywordInput(keywordParam);
  }, [keywordParam]);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const params = {};
      if (keywordParam.trim()) params.keyword = keywordParam.trim();
      if (sortParam) params.sort = sortParam;
      const res = await orderApi.getAllOrders(params);
      const list = res.data?.data || [];
      setOrders(list);

      const drafts = {};
      for (const order of list) {
        drafts[order._id] = order.orderStatus;
      }
      setStatusDrafts(drafts);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể tải danh sách đơn hàng.'));
    } finally {
      setLoading(false);
    }
  }, [keywordParam, sortParam]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Nhóm đơn hàng theo khách hàng (giữ nguyên thứ tự đã lọc & sắp xếp từ backend)
  const groupedOrders = useMemo(() => {
    const map = new Map();
    for (const order of orders) {
      if (!order.user) continue;
      const uid = order.user._id;
      if (!map.has(uid)) {
        map.set(uid, { user: order.user, orders: [] });
      }
      map.get(uid).orders.push(order);
    }
    return Array.from(map.values());
  }, [orders]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const next = {};
    if (keywordInput.trim()) next.keyword = keywordInput.trim();
    if (sortParam) next.sort = sortParam;
    setSearchParams(next);
  };

  const handleSortChange = (e) => {
    const newSort = e.target.value;
    const next = {};
    if (keywordInput.trim()) next.keyword = keywordInput.trim();
    if (newSort) next.sort = newSort;
    setSearchParams(next);
  };

  const handleClearFilter = () => {
    setKeywordInput('');
    setSearchParams({});
  };

  const handleUpdateStatus = async (e, orderId) => {
    e.preventDefault();
    setSuccessMessage('');
    setErrorMessage('');
    const newStatus = statusDrafts[orderId];
    try {
      const res = await orderApi.updateStatus(orderId, newStatus);
      setOrders((prev) =>
        prev.map((o) => (o._id === orderId ? { ...o, orderStatus: newStatus } : o))
      );
      setSuccessMessage(res.data?.message || 'Đã cập nhật trạng thái đơn hàng thành công!');
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Cập nhật trạng thái đơn hàng thất bại!'));
    }
  };

  return (
    <div className="store-page orders-page">
      <h2>Quản lý toàn bộ đơn hàng (Admin)</h2>

      <div
        style={{
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '10px',
        }}
      >
        <Link
          to="/"
          style={{ textDecoration: 'none', color: '#007bff', fontWeight: 'bold', fontSize: '15px' }}
        >
          ← Quay lại trang chủ
        </Link>
      </div>

      <div
        style={{
          marginBottom: '25px',
          background: '#fff',
          padding: '15px',
          borderRadius: '8px',
          boxShadow: '0 2px 6px rgba(0,0,0,0.06)',
          border: '1px solid #e0e0e0',
        }}
      >
        <form
          onSubmit={handleSearchSubmit}
          style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}
        >
          <input
            type="text"
            name="keyword"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            placeholder="🔍 Tìm kiếm theo tên khách hàng hoặc tên tài khoản..."
            style={{
              flex: 1,
              minWidth: '260px',
              padding: '10px 14px',
              border: '1px solid #ccc',
              borderRadius: '6px',
              fontSize: '14px',
            }}
          />

          <select
            name="sort"
            value={sortParam}
            onChange={handleSortChange}
            style={{
              padding: '10px 14px',
              border: '1px solid #ccc',
              borderRadius: '6px',
              background: '#fff',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            <option value="">-- Sắp xếp theo tên khách hàng --</option>
            <option value="name_asc">Tên khách hàng: A → Z</option>
            <option value="name_desc">Tên khách hàng: Z → A</option>
          </select>

          <button
            type="submit"
            style={{
              padding: '10px 22px',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '14px',
            }}
          >
            Tìm kiếm
          </button>

          {(keywordParam || sortParam) && (
            <button
              type="button"
              onClick={handleClearFilter}
              style={{
                padding: '10px 18px',
                backgroundColor: '#6c757d',
                color: 'white',
                border: 'none',
                borderRadius: '6px',
                fontSize: '14px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Xóa lọc
            </button>
          )}
        </form>
      </div>

      <Alert type="success" message={successMessage} />
      <Alert type="error" message={errorMessage} />

      {loading ? (
        <p style={{ textAlign: 'center', color: '#666' }}>Đang tải đơn hàng...</p>
      ) : groupedOrders.length === 0 ? (
        <div
          className="empty-orders"
          style={{
            padding: '40px 20px',
            background: '#fff',
            borderRadius: '8px',
            border: '1px dashed #ccc',
            marginTop: '20px',
            textAlign: 'center',
          }}
        >
          {keywordParam ? (
            <>
              <p style={{ fontSize: '16px', color: '#555', margin: '0 0 10px' }}>
                Không tìm thấy đơn hàng nào phù hợp với từ khóa: &quot;<strong>{keywordParam}</strong>
                &quot;.
              </p>
              <button
                type="button"
                onClick={handleClearFilter}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#007bff',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontSize: '15px',
                }}
              >
                Xem tất cả đơn hàng
              </button>
            </>
          ) : (
            <p style={{ fontSize: '16px', color: '#666', margin: 0 }}>
              Hệ thống chưa có đơn hàng nào.
            </p>
          )}
        </div>
      ) : (
        groupedOrders.map(({ user, orders: userOrders }) => (
          <div key={user._id}>
            <div
              style={{
                backgroundColor: '#f8f9fa',
                padding: '10px',
                borderLeft: '5px solid #007bff',
                marginTop: '30px',
                borderRadius: '4px',
              }}
            >
              <h3 style={{ margin: 0, color: '#333' }}>
                Khách hàng: {user.fullName?.trim() ? user.fullName : user.username}{' '}
                <span style={{ fontSize: '14px', fontWeight: 'normal', color: '#666' }}>
                  (Tài khoản: {user.username})
                </span>
              </h3>
              <p style={{ margin: '5px 0 0 0', fontSize: '14px', color: '#666' }}>
                Email: {user.email || 'N/A'} | SĐT: {user.phoneNumber || 'N/A'}
              </p>
            </div>

            <table>
              <thead>
                <tr>
                  <th style={{ width: '80px' }}>Mã đơn hàng</th>
                  <th style={{ width: '80px' }}>Hình ảnh sản phẩm</th>
                  <th style={{ width: '250px' }}>Tên sản phẩm</th>
                  <th style={{ width: '200px' }}>Giá trị đơn hàng</th>
                  <th>Ngày đặt</th>
                  <th>Người nhận</th>
                  <th>SĐT giao hàng</th>
                  <th>Địa chỉ giao hàng</th>
                  <th>Trạng thái hiện tại</th>
                  <th>Cập nhật trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {userOrders.map((order) => (
                  <tr key={order._id}>
                    <td style={{ fontSize: '12px', wordBreak: 'break-all' }}>{order._id}</td>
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
                    <td
                      style={{
                        fontWeight: 'bold',
                        lineHeight: 1.5,
                        textAlign: 'left',
                        padding: '10px 15px',
                      }}
                    >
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
                    <td>
                      <form
                        onSubmit={(e) => handleUpdateStatus(e, order._id)}
                        style={{
                          margin: 0,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '5px',
                        }}
                      >
                        <select
                          value={statusDrafts[order._id] || order.orderStatus}
                          onChange={(e) =>
                            setStatusDrafts((prev) => ({
                              ...prev,
                              [order._id]: e.target.value,
                            }))
                          }
                        >
                          {ORDER_STATUS_LIST.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                        <button type="submit" className="btn-update">
                          Lưu
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
    </div>
  );
}
