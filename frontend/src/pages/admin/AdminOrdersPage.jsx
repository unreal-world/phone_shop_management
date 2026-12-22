import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '../../components/Header';
import Alert from '../../components/Alert';
import OrderStatusBadge from '../../components/OrderStatusBadge';
import orderApi from '../../api/orderApi';
import { ORDER_STATUS_LIST, getOrderStatusLabel } from '../../constants/orderStatus';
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
  const hasLoadedRef = useRef(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    setKeywordInput(keywordParam);
  }, [keywordParam]);

  useEffect(() => {
    const trimmed = keywordInput.trim();
    if (trimmed === keywordParam) return;

    const timer = setTimeout(() => {
      const next = {};
      if (trimmed) next.keyword = trimmed;
      if (sortParam) next.sort = sortParam;
      setSearchParams(next, { replace: true });
    }, 200);

    return () => clearTimeout(timer);
  }, [keywordInput, keywordParam, sortParam, setSearchParams]);

  const fetchOrders = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setLoading(true);
    }
    setErrorMessage('');
    try {
      const params = {};
      if (keywordParam.trim()) params.keyword = keywordParam.trim();
      if (sortParam) params.sort = sortParam;
      const res = await orderApi.getAllOrders(params);
      const list = res.data?.data || [];
      setOrders(list);
      hasLoadedRef.current = true;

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
      const updatedOrder = res.data?.data;
      setOrders((prev) =>
        prev.map((o) =>
          o._id === orderId
            ? updatedOrder || { ...o, orderStatus: newStatus }
            : o
        )
      );
      setSuccessMessage(res.data?.message || 'Đã cập nhật trạng thái đơn hàng thành công!');
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Cập nhật trạng thái đơn hàng thất bại!'));
    }
  };

  return (
    <div className="app-shell">
      <Header />

      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Quản lý đơn hàng</h1>
            <p className="page-subtitle">
              Theo dõi, tìm kiếm và cập nhật trạng thái xử lý đơn hàng của toàn bộ khách hàng
            </p>
          </div>
          <Link to="/" className="back-link">
            ← Quay lại trang chủ
          </Link>
        </div>

        <section className="catalog-toolbar" aria-label="Tìm kiếm và sắp xếp đơn hàng">
          <form onSubmit={handleSearchSubmit} className="search-filter-form">
            <div className="search-input-wrap">
              <span className="search-input-icon" aria-hidden="true">
                <svg
                  width="17"
                  height="17"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="11" cy="11" r="8" />
                  <line x1="21" y1="21" x2="16.65" y2="16.65" />
                </svg>
              </span>
              <input
                type="text"
                name="keyword"
                className="form-input"
                value={keywordInput}
                onChange={(e) => setKeywordInput(e.target.value)}
                placeholder="Tìm kiếm theo tên khách hàng, tài khoản, người nhận hoặc mã đơn..."
              />
              {keywordInput && (
                <button
                  type="button"
                  className="search-clear-btn"
                  onClick={() => setKeywordInput('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                >
                  ×
                </button>
              )}
            </div>

            <select
              name="sort"
              className="form-select sort-select"
              value={sortParam}
              onChange={handleSortChange}
            >
              <option value="">Sắp xếp: Mặc định</option>
              <option value="date_desc">Ngày đặt: Mới nhất</option>
              <option value="date_asc">Ngày đặt: Cũ nhất</option>
              <option value="name_asc">Tên khách hàng: A → Z</option>
              <option value="name_desc">Tên khách hàng: Z → A</option>
            </select>
          </form>
        </section>

        <Alert type="success" message={successMessage} onClose={() => setSuccessMessage('')} />
        <Alert type="error" message={errorMessage} onClose={() => setErrorMessage('')} />

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Đang tải danh sách đơn hàng...</span>
          </div>
        ) : groupedOrders.length === 0 ? (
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
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
            </div>
            {keywordParam ? (
              <>
                <h3>Không tìm thấy đơn hàng phù hợp</h3>
                <p>Không có đơn hàng nào khớp với từ khóa &quot;{keywordParam}&quot;.</p>
                <button type="button" onClick={handleClearFilter} className="btn btn-soft-primary">
                  Xem tất cả đơn hàng
                </button>
              </>
            ) : (
              <>
                <h3>Chưa có đơn hàng nào</h3>
                <p>Hệ thống chưa ghi nhận đơn đặt hàng nào từ khách hàng.</p>
              </>
            )}
          </div>
        ) : (
          groupedOrders.map(({ user, orders: userOrders }) => {
            const customerName = user.fullName?.trim() ? user.fullName : user.username;
            const initial = (customerName || 'K').trim().charAt(0).toUpperCase();
            return (
              <section key={user._id} className="orders-card">
                <div className="customer-group-header">
                  <div className="customer-group-identity">
                    <div className="customer-avatar">{initial}</div>
                    <div>
                      <h3 className="customer-group-name">
                        {customerName}
                        <span className="customer-group-handle">@{user.username}</span>
                      </h3>
                      <div className="customer-group-meta">
                        <span>Email: {user.email || 'N/A'}</span>
                        <span>·</span>
                        <span>SĐT: {user.phoneNumber || 'N/A'}</span>
                      </div>
                    </div>
                  </div>
                  <span className="cart-count-pill">{userOrders.length} đơn hàng</span>
                </div>

                <div className="table-scroll">
                  <table className="data-table data-table--orders">
                    <thead>
                      <tr>
                        <th>Đơn hàng</th>
                        <th>Sản phẩm</th>
                        <th>Giá trị</th>
                        <th>Giao hàng</th>
                        <th>Trạng thái</th>
                        <th>Cập nhật</th>
                      </tr>
                    </thead>
                    <tbody>
                      {userOrders.map((order) => (
                        <tr key={order._id}>
                          <td>
                            <div className="order-meta-cell">
                              <span className="order-id-code" title={order._id}>
                                #{order._id.slice(-8).toUpperCase()}
                              </span>
                              <span className="order-date-cell">
                                {formatDate(order.orderDate)}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div className="order-items-stack">
                              {(order.items || []).map((item, idx) => (
                                <div key={item._id || idx} className="order-item-row">
                                  {item.product?.image ? (
                                    <img
                                      src={getImageUrl(item.product.image)}
                                      alt={item.product.productName || 'Sản phẩm'}
                                      className="order-thumb-img"
                                    />
                                  ) : (
                                    <span className="order-thumb-fallback">—</span>
                                  )}
                                  <span className="order-product-line">
                                    {item.product?.productName || 'Sản phẩm'}
                                    <span className="order-product-qty">×{item.quantity}</span>
                                  </span>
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
                                    -{formatVND(order.discount)}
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
                          <td>
                            <div className="order-shipping-cell">
                              <div className="order-shipping-person">
                                <strong>{order.receiver}</strong>
                                <span>· {order.phoneNumber}</span>
                              </div>
                              <div className="order-address-cell">
                                {formatAddress(order.address)}
                              </div>
                            </div>
                          </td>
                          <td>
                            <div className="order-status-cell">
                              <OrderStatusBadge status={order.orderStatus} />
                              {order.updatedBy && (
                                <span className="order-handler-chip">
                                  {order.updatedBy.fullName?.trim() || order.updatedBy.username}
                                  <span className="order-handler-role">
                                    {order.updatedBy.role === 'ADMIN' ? 'Admin' : 'NV'}
                                  </span>
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            <form
                              onSubmit={(e) => handleUpdateStatus(e, order._id)}
                              className="status-update-form"
                            >
                              <select
                                className="form-select status-update-select"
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
                                    {getOrderStatusLabel(st)}
                                  </option>
                                ))}
                              </select>
                              <button type="submit" className="btn btn-primary btn-sm">
                                Lưu
                              </button>
                            </form>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            );
          })
        )}
      </main>
    </div>
  );
}
