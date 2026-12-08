import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Alert from '../components/Alert';
import userApi from '../api/userApi';
import cartApi from '../api/cartApi';
import orderApi from '../api/orderApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatNumber, formatVND, getImageUrl, getErrorMessage } from '../utils/format';

export default function CartPage() {
  const { user } = useAuth();
  const { items, rawTotal, loading, updateCartItem, removeCartItem, clearLocalCart } = useCart();
  const navigate = useNavigate();

  const [quantities, setQuantities] = useState({});
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('new');

  const [receiver, setReceiver] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [city, setCity] = useState('');
  const [ward, setWard] = useState('');
  const [street, setStreet] = useState('');
  const [houseNumber, setHouseNumber] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [discountCode, setDiscountCode] = useState('');
  const [discountPreview, setDiscountPreview] = useState(null);
  const [discountError, setDiscountError] = useState('');

  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const map = {};
    for (const item of items) {
      if (item.product?._id) {
        map[item.product._id] = item.quantity;
      }
    }
    setQuantities(map);
    setDiscountPreview(null);
  }, [items]);

  useEffect(() => {
    if (user) {
      setReceiver(user.fullName?.trim() ? user.fullName : user.username || '');
      setPhoneNumber(user.phoneNumber || '');
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    const loadAddresses = async () => {
      try {
        const res = await userApi.getMyAddresses();
        const list = res.data?.data || [];
        if (active) {
          setAddresses(list);
          setSelectedAddressId(list.length > 0 ? list[0]._id : 'new');
        }
      } catch {
        if (active) {
          setAddresses([]);
          setSelectedAddressId('new');
        }
      }
    };
    loadAddresses();
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateQty = async (e, productId) => {
    e.preventDefault();
    setErrorMessage('');
    const qty = Number(quantities[productId]);
    try {
      await updateCartItem(productId, qty);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể cập nhật số lượng.'));
    }
  };

  const handleRemove = async (productId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa sản phẩm này khỏi giỏ hàng?')) return;
    setErrorMessage('');
    try {
      await removeCartItem(productId);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể xóa sản phẩm khỏi giỏ hàng.'));
    }
  };

  const handlePreviewDiscount = async () => {
    setDiscountError('');
    try {
      const res = await cartApi.previewDiscount(discountCode.trim());
      setDiscountPreview(res.data?.data || null);
    } catch {
      setDiscountPreview(null);
      setDiscountError('Không thể kiểm tra mã giảm giá.');
    }
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    const errors = {};
    if (!receiver.trim()) {
      errors.receiver = 'Họ và tên người nhận không được để trống!';
    }
    if (!phoneNumber.trim()) {
      errors.phoneNumber = 'Số điện thoại không được để trống!';
    }
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);

    try {
      const res = await orderApi.createOrder({
        receiver: receiver.trim(),
        phoneNumber: phoneNumber.trim(),
        selectedAddressId,
        city,
        ward,
        street,
        houseNumber,
        paymentMethod,
        discountCode: discountCode.trim(),
      });
      clearLocalCart();
      navigate('/', {
        replace: true,
        state: {
          successMessage: res.data?.message || 'Đặt hàng thành công!',
        },
      });
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Đặt hàng thất bại, vui lòng thử lại!'));
    } finally {
      setSubmitting(false);
    }
  };

  const isNewAddress = addresses.length === 0 || selectedAddressId === 'new';

  return (
    <div className="store-page cart-page">
      <h2>Giỏ hàng của bạn</h2>

      <div style={{ marginBottom: '20px' }}>
        <Link to="/" style={{ textDecoration: 'none', color: '#007bff', fontWeight: 'bold' }}>
          ← Tiếp tục mua sắm
        </Link>
      </div>

      <Alert type="error" message={errorMessage} />

      {loading ? (
        <p style={{ textAlign: 'center', color: '#666' }}>Đang tải giỏ hàng...</p>
      ) : items.length === 0 ? (
        <div className="empty-cart">
          <p>Giỏ hàng của bạn đang trống.</p>
          <Link to="/" style={{ color: '#007bff' }}>
            Đến trang sản phẩm
          </Link>
        </div>
      ) : (
        <div className="cart-container">
          <div className="cart-items">
            <table>
              <thead>
                <tr>
                  <th>Hình ảnh</th>
                  <th>Tên sản phẩm</th>
                  <th>Đơn giá</th>
                  <th>Số lượng</th>
                  <th>Thành tiền</th>
                  <th>Hành động</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const prod = item.product;
                  return (
                    <tr key={prod._id}>
                      <td>
                        {prod.image ? (
                          <img
                            src={getImageUrl(prod.image)}
                            alt={prod.productName}
                            style={{
                              maxWidth: '60px',
                              height: '60px',
                              objectFit: 'contain',
                              borderRadius: '4px',
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: '60px',
                              height: '60px',
                              backgroundColor: '#f5f5f5',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: '#999',
                              borderRadius: '4px',
                              fontSize: '10px',
                              margin: '0 auto',
                            }}
                          >
                            Không có ảnh
                          </div>
                        )}
                      </td>
                      <td>{prod.productName}</td>
                      <td>{formatNumber(prod.price)}</td>
                      <td>
                        <form
                          onSubmit={(e) => handleUpdateQty(e, prod._id)}
                          style={{
                            margin: 0,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                          }}
                        >
                          <input
                            type="number"
                            min="1"
                            max={prod.stockQuantity > 0 ? prod.stockQuantity : undefined}
                            value={quantities[prod._id] ?? item.quantity}
                            onChange={(e) =>
                              setQuantities((prev) => ({
                                ...prev,
                                [prod._id]: e.target.value,
                              }))
                            }
                            style={{ width: '60px', padding: '4px' }}
                          />
                          <button type="submit" className="btn-update">
                            Cập nhật
                          </button>
                        </form>
                      </td>
                      <td>{formatNumber(prod.price * item.quantity)}</td>
                      <td>
                        <button
                          type="button"
                          onClick={() => handleRemove(prod._id)}
                          className="btn-remove"
                        >
                          Xóa
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="total-price">Tổng cộng: {formatVND(rawTotal)}</div>
          </div>

          <div className="checkout-form">
            <h3>Thông tin thanh toán</h3>
            <form onSubmit={handleCheckout} noValidate>
              <div className="form-group">
                <label htmlFor="receiver">
                  Họ và tên người nhận <span style={{ color: 'red' }}>*</span>:
                </label>
                <input
                  type="text"
                  id="receiver"
                  placeholder="Nhập họ và tên người nhận"
                  value={receiver}
                  onChange={(e) => {
                    setReceiver(e.target.value);
                    if (fieldErrors.receiver) setFieldErrors((p) => ({ ...p, receiver: '' }));
                  }}
                  required
                />
                {fieldErrors.receiver && (
                  <div style={{ color: '#dc3545', fontSize: '13px', marginTop: '4px' }}>
                    {fieldErrors.receiver}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="phoneNumber">
                  Số điện thoại <span style={{ color: 'red' }}>*</span>:
                </label>
                <input
                  type="text"
                  id="phoneNumber"
                  placeholder="Nhập số điện thoại nhận hàng"
                  value={phoneNumber}
                  onChange={(e) => {
                    setPhoneNumber(e.target.value);
                    if (fieldErrors.phoneNumber) {
                      setFieldErrors((p) => ({ ...p, phoneNumber: '' }));
                    }
                  }}
                  required
                />
                {fieldErrors.phoneNumber && (
                  <div style={{ color: '#dc3545', fontSize: '13px', marginTop: '4px' }}>
                    {fieldErrors.phoneNumber}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Địa chỉ giao hàng:</label>

                {addresses.length > 0 && (
                  <div
                    style={{
                      marginBottom: '15px',
                      border: '1px solid #ddd',
                      padding: '10px',
                      borderRadius: '4px',
                      backgroundColor: '#fafafa',
                    }}
                  >
                    <p style={{ marginTop: 0, fontWeight: 'bold', marginBottom: '10px' }}>
                      Chọn địa chỉ đã lưu:
                    </p>
                    {addresses.map((addr) => (
                      <div key={addr._id} style={{ marginBottom: '8px' }}>
                        <label
                          style={{
                            fontWeight: 'normal',
                            cursor: 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <input
                            type="radio"
                            name="selectedAddressId"
                            value={addr._id}
                            checked={selectedAddressId === addr._id}
                            onChange={() => setSelectedAddressId(addr._id)}
                            style={{ width: 'auto' }}
                          />
                          <span>
                            {addr.houseNumber}, {addr.street}, {addr.ward}, {addr.city}
                          </span>
                        </label>
                      </div>
                    ))}
                    <div
                      style={{
                        marginBottom: '5px',
                        marginTop: '10px',
                        paddingTop: '10px',
                        borderTop: '1px solid #eee',
                      }}
                    >
                      <label
                        style={{
                          fontWeight: 'bold',
                          color: '#007bff',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                        }}
                      >
                        <input
                          type="radio"
                          name="selectedAddressId"
                          value="new"
                          checked={selectedAddressId === 'new'}
                          onChange={() => setSelectedAddressId('new')}
                          style={{ width: 'auto' }}
                        />
                        <span>+ Nhập địa chỉ mới</span>
                      </label>
                    </div>
                  </div>
                )}

                {isNewAddress && (
                  <div style={{ marginBottom: '10px' }}>
                    <input
                      type="text"
                      placeholder="Thành phố/Tỉnh"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      required
                      style={{ marginBottom: '8px' }}
                    />
                    <input
                      type="text"
                      placeholder="Phường/Xã"
                      value={ward}
                      onChange={(e) => setWard(e.target.value)}
                      required
                      style={{ marginBottom: '8px' }}
                    />
                    <input
                      type="text"
                      placeholder="Tên đường"
                      value={street}
                      onChange={(e) => setStreet(e.target.value)}
                      required
                      style={{ marginBottom: '8px' }}
                    />
                    <input
                      type="text"
                      placeholder="Số nhà"
                      value={houseNumber}
                      onChange={(e) => setHouseNumber(e.target.value)}
                      required
                    />
                  </div>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="paymentMethod">Phương thức thanh toán:</label>
                <select
                  id="paymentMethod"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  style={{ backgroundColor: '#fff' }}
                >
                  <option value="COD">Thanh toán khi nhận hàng (COD)</option>
                  <option value="BANK_TRANSFER">Chuyển khoản ngân hàng</option>
                  <option value="MOMO">Ví điện tử MoMo</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="discountCode">Mã giảm giá (nếu có):</label>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <input
                    type="text"
                    id="discountCode"
                    placeholder="VD: SALE10, GIAM200K..."
                    value={discountCode}
                    onChange={(e) => setDiscountCode(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={handlePreviewDiscount}
                    style={{
                      padding: '8px 16px',
                      background: '#28a745',
                      color: 'white',
                      border: 'none',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Áp dụng
                  </button>
                </div>

                {discountError && (
                  <div
                    style={{
                      marginTop: '10px',
                      padding: '10px',
                      borderRadius: '4px',
                      fontSize: '14px',
                      backgroundColor: '#f8d7da',
                      color: '#721c24',
                      border: '1px solid #f5c6cb',
                    }}
                  >
                    ❌ {discountError}
                  </div>
                )}

                {discountPreview && (
                  <div
                    style={{
                      marginTop: '10px',
                      padding: '10px',
                      borderRadius: '4px',
                      fontSize: '14px',
                      ...(discountPreview.saved > 0
                        ? {
                            backgroundColor: '#d4edda',
                            color: '#155724',
                            border: '1px solid #c3e6cb',
                          }
                        : {
                            backgroundColor: '#fff3cd',
                            color: '#856404',
                            border: '1px solid #ffc107',
                          }),
                    }}
                  >
                    {discountPreview.saved > 0 ? (
                      <>
                        ✅ {discountPreview.description}
                        <br />
                        Tiết kiệm: <strong>{Math.round(discountPreview.saved).toLocaleString('vi-VN')}đ</strong>
                        <br />
                        Tổng thanh toán:{' '}
                        <strong>
                          {Math.round(discountPreview.discountedTotal).toLocaleString('vi-VN')}đ
                        </strong>
                      </>
                    ) : (
                      <>ℹ️ {discountPreview.description}</>
                    )}
                  </div>
                )}
              </div>

              <button type="submit" className="btn-checkout" disabled={submitting}>
                {submitting ? 'Đang xử lý...' : 'Xác nhận thanh toán'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
