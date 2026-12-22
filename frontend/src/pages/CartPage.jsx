import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Alert from '../components/Alert';
import userApi from '../api/userApi';
import cartApi from '../api/cartApi';
import orderApi from '../api/orderApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatVND, getImageUrl, getErrorMessage } from '../utils/format';

export default function CartPage() {
  const { user } = useAuth();
  const { items, loading, updateCartItem, removeCartItem, clearLocalCart } = useCart();
  const navigate = useNavigate();
  const qtyTimersRef = useRef({});
  const appliedCodeRef = useRef('');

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
  const [promoFeedback, setPromoFeedback] = useState('');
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
  }, [items]);

  useEffect(() => {
    if (items.length === 0 || !appliedCodeRef.current) {
      setDiscountPreview(null);
      return;
    }

    let active = true;
    cartApi
      .previewDiscount(appliedCodeRef.current)
      .then((res) => {
        if (active) {
          setDiscountPreview(res.data?.data || null);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [items]);

  useEffect(() => {
    const timers = qtyTimersRef.current;
    return () => {
      Object.values(timers).forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    if (!promoFeedback && !discountError) return;
    const timer = setTimeout(() => {
      setPromoFeedback('');
      setDiscountError('');
    }, 3000);
    return () => clearTimeout(timer);
  }, [promoFeedback, discountError]);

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

  const commitQtyChange = async (productId, nextQty, fallbackQty) => {
    setErrorMessage('');
    try {
      await updateCartItem(productId, nextQty);
    } catch (err) {
      setQuantities((prev) => ({ ...prev, [productId]: fallbackQty }));
      setErrorMessage(getErrorMessage(err, 'Không thể cập nhật số lượng.'));
    }
  };

  const clampQty = (value, maxStock) => {
    let parsed = parseInt(value, 10);
    if (!Number.isFinite(parsed) || parsed < 1) parsed = 1;
    if (maxStock > 0 && parsed > maxStock) parsed = maxStock;
    return parsed;
  };

  const handleStepQty = (prod, currentQty, delta) => {
    const maxStock = prod.stockQuantity > 0 ? prod.stockQuantity : 0;
    const nextQty = clampQty(currentQty + delta, maxStock);
    if (nextQty === currentQty) return;

    if (qtyTimersRef.current[prod._id]) {
      clearTimeout(qtyTimersRef.current[prod._id]);
    }
    setQuantities((prev) => ({ ...prev, [prod._id]: nextQty }));
    commitQtyChange(prod._id, nextQty, currentQty);
  };

  const handleInputQtyChange = (prod, serverQty, rawValue) => {
    setQuantities((prev) => ({ ...prev, [prod._id]: rawValue }));

    if (qtyTimersRef.current[prod._id]) {
      clearTimeout(qtyTimersRef.current[prod._id]);
    }

    if (rawValue === '') return;

    const maxStock = prod.stockQuantity > 0 ? prod.stockQuantity : 0;
    const nextQty = clampQty(rawValue, maxStock);
    if (String(nextQty) !== String(rawValue)) {
      setQuantities((prev) => ({ ...prev, [prod._id]: nextQty }));
    }

    qtyTimersRef.current[prod._id] = setTimeout(() => {
      commitQtyChange(prod._id, nextQty, serverQty);
    }, 250);
  };

  const handleInputQtyBlur = (prod, serverQty) => {
    const rawValue = quantities[prod._id];
    if (rawValue === '' || rawValue === undefined || Number.isNaN(Number(rawValue))) {
      setQuantities((prev) => ({ ...prev, [prod._id]: serverQty }));
    }
  };

  const handleRemove = async (productId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa sản phẩm này khỏi giỏ hàng?')) return;
    setErrorMessage('');
    if (qtyTimersRef.current[productId]) {
      clearTimeout(qtyTimersRef.current[productId]);
    }
    try {
      await removeCartItem(productId);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể xóa sản phẩm khỏi giỏ hàng.'));
    }
  };

  const handlePreviewDiscount = async () => {
    setDiscountError('');
    setPromoFeedback('');
    const code = discountCode.trim();
    appliedCodeRef.current = code;
    try {
      const res = await cartApi.previewDiscount(code);
      const data = res.data?.data || null;
      setDiscountPreview(data);
      if (data?.description) {
        setPromoFeedback(data.description);
      }
    } catch {
      setDiscountError('Không thể kiểm tra mã giảm giá.');
    }
  };

  const isNewAddress = addresses.length === 0 || selectedAddressId === 'new';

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
    if (isNewAddress) {
      if (!city.trim()) errors.city = 'Vui lòng nhập Thành phố / Tỉnh!';
      if (!ward.trim()) errors.ward = 'Vui lòng nhập Phường / Xã!';
      if (!street.trim()) errors.street = 'Vui lòng nhập Tên đường!';
      if (!houseNumber.trim()) errors.houseNumber = 'Vui lòng nhập Số nhà!';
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
        city: city.trim(),
        ward: ward.trim(),
        street: street.trim(),
        houseNumber: houseNumber.trim(),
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

  const getEffectiveQty = (item) => {
    const raw = quantities[item.product._id];
    const parsed = parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed >= 1 ? parsed : item.quantity;
  };

  const liveItemCount = items.reduce((sum, item) => sum + getEffectiveQty(item), 0);
  const liveRawTotal = items.reduce(
    (sum, item) => sum + item.product.price * getEffectiveQty(item),
    0
  );

  const hasDiscount = Boolean(discountPreview && discountPreview.saved > 0);
  const displaySaved = hasDiscount
    ? discountPreview.rawTotal === liveRawTotal
      ? discountPreview.saved
      : Math.min(liveRawTotal, discountPreview.saved)
    : 0;
  const displayFinalTotal = Math.max(0, liveRawTotal - displaySaved);

  return (
    <div className="app-shell">
      <Header />

      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Giỏ hàng của bạn</h1>
            <p className="page-subtitle">Kiểm tra sản phẩm và điền thông tin giao hàng để hoàn tất đơn</p>
          </div>
          <Link to="/" className="back-link">
            ← Tiếp tục mua sắm
          </Link>
        </div>

        <Alert type="error" message={errorMessage} onClose={() => setErrorMessage('')} />

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Đang tải giỏ hàng...</span>
          </div>
        ) : items.length === 0 ? (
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
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
            </div>
            <h3>Giỏ hàng đang trống</h3>
            <p>Hãy chọn những chiếc điện thoại yêu thích và thêm vào giỏ hàng để đặt mua.</p>
            <Link to="/" className="btn btn-primary">
              Khám phá sản phẩm
            </Link>
          </div>
        ) : (
          <div className="cart-layout">
            <section className="cart-panel">
              <div className="cart-panel-head">
                <h3>Sản phẩm đã chọn</h3>
                <span className="cart-count-pill">{liveItemCount} sản phẩm</span>
              </div>

              <div className="cart-item-list">
                {items.map((item) => {
                  const prod = item.product;
                  const effectiveQty = getEffectiveQty(item);
                  const maxStock = prod.stockQuantity > 0 ? prod.stockQuantity : undefined;
                  return (
                    <div key={prod._id} className="cart-item-row">
                      <div className="cart-thumb">
                        {prod.image ? (
                          <img src={getImageUrl(prod.image)} alt={prod.productName} />
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                            No img
                          </span>
                        )}
                      </div>

                      <div className="cart-item-info">
                        <h4 className="cart-item-name">{prod.productName}</h4>
                        <div className="cart-item-unit">Đơn giá: {formatVND(prod.price)}</div>
                        <div className="cart-qty-actions">
                          <div className="qty-stepper">
                            <button
                              type="button"
                              className="qty-stepper-btn"
                              onClick={() => handleStepQty(prod, effectiveQty, -1)}
                              disabled={effectiveQty <= 1}
                              aria-label="Giảm số lượng"
                            >
                              −
                            </button>
                            <input
                              type="number"
                              min="1"
                              max={maxStock}
                              className="qty-stepper-input"
                              value={quantities[prod._id] ?? item.quantity}
                              onChange={(e) =>
                                handleInputQtyChange(prod, item.quantity, e.target.value)
                              }
                              onBlur={() => handleInputQtyBlur(prod, item.quantity)}
                              aria-label={`Số lượng ${prod.productName}`}
                            />
                            <button
                              type="button"
                              className="qty-stepper-btn"
                              onClick={() => handleStepQty(prod, effectiveQty, 1)}
                              disabled={maxStock !== undefined && effectiveQty >= maxStock}
                              aria-label="Tăng số lượng"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRemove(prod._id)}
                            className="btn btn-soft-danger btn-sm"
                          >
                            Xóa
                          </button>
                        </div>
                      </div>

                      <div className="cart-item-right">
                        <div className="cart-item-subtotal">
                          {formatVND(prod.price * effectiveQty)}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="cart-summary-bar">
                <div className="cart-summary-row">
                  <span className="cart-summary-label">Tạm tính</span>
                  <span className={hasDiscount ? 'cart-summary-subtotal' : 'cart-summary-total'}>
                    {formatVND(liveRawTotal)}
                  </span>
                </div>

                {hasDiscount && (
                  <>
                    <div className="cart-summary-row cart-summary-row--discount">
                      <div className="cart-summary-discount-info">
                        <span className="cart-summary-label">Giảm giá</span>
                        <span className="cart-discount-tag">{discountPreview.description}</span>
                      </div>
                      <span className="cart-summary-discount-val">-{formatVND(displaySaved)}</span>
                    </div>

                    <div className="cart-summary-divider" />

                    <div className="cart-summary-row">
                      <span className="cart-summary-final-label">Tổng thanh toán</span>
                      <span className="cart-summary-total">{formatVND(displayFinalTotal)}</span>
                    </div>
                  </>
                )}
              </div>
            </section>

            <aside className="checkout-panel">
              <div className="checkout-panel-head">
                <h3>Thông tin thanh toán</h3>
              </div>

              <div className="checkout-panel-body">
                <form onSubmit={handleCheckout} noValidate>
                  <div className="checkout-group">
                    <label htmlFor="receiver" className="field-label">
                      Họ và tên người nhận <span className="field-required">*</span>
                    </label>
                    <input
                      type="text"
                      id="receiver"
                      className="form-input"
                      placeholder="Nhập họ và tên người nhận"
                      value={receiver}
                      onChange={(e) => {
                        setReceiver(e.target.value);
                        if (fieldErrors.receiver) setFieldErrors((p) => ({ ...p, receiver: '' }));
                      }}
                      required
                    />
                    {fieldErrors.receiver && (
                      <div className="field-error">{fieldErrors.receiver}</div>
                    )}
                  </div>

                  <div className="checkout-group">
                    <label htmlFor="phoneNumber" className="field-label">
                      Số điện thoại <span className="field-required">*</span>
                    </label>
                    <input
                      type="text"
                      id="phoneNumber"
                      className="form-input"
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
                      <div className="field-error">{fieldErrors.phoneNumber}</div>
                    )}
                  </div>

                  <div className="checkout-group">
                    <label className="field-label">
                      Địa chỉ giao hàng <span className="field-required">*</span>
                    </label>

                    {addresses.length > 0 && (
                      <div className="address-radio-list">
                        {addresses.map((addr) => {
                          const selected = selectedAddressId === addr._id;
                          return (
                            <label
                              key={addr._id}
                              className={`address-radio-card${
                                selected ? ' address-radio-card--selected' : ''
                              }`}
                            >
                              <input
                                type="radio"
                                name="selectedAddressId"
                                value={addr._id}
                                checked={selected}
                                onChange={() => {
                                  setSelectedAddressId(addr._id);
                                  setFieldErrors((p) => ({
                                    ...p,
                                    city: '',
                                    ward: '',
                                    street: '',
                                    houseNumber: '',
                                  }));
                                }}
                              />
                              <span>
                                {[addr.houseNumber, addr.street, addr.ward, addr.city]
                                  .filter(Boolean)
                                  .join(', ')}
                              </span>
                            </label>
                          );
                        })}

                        <label
                          className={`address-radio-card address-radio-card--new${
                            selectedAddressId === 'new' ? ' address-radio-card--selected' : ''
                          }`}
                        >
                          <input
                            type="radio"
                            name="selectedAddressId"
                            value="new"
                            checked={selectedAddressId === 'new'}
                            onChange={() => setSelectedAddressId('new')}
                          />
                          <span>+ Nhập địa chỉ giao hàng mới</span>
                        </label>
                      </div>
                    )}

                    {isNewAddress && (
                      <div className="new-address-grid">
                        <div>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Thành phố / Tỉnh *"
                            value={city}
                            onChange={(e) => {
                              setCity(e.target.value);
                              if (fieldErrors.city) setFieldErrors((p) => ({ ...p, city: '' }));
                            }}
                            required
                          />
                          {fieldErrors.city && (
                            <div className="field-error">{fieldErrors.city}</div>
                          )}
                        </div>
                        <div>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Phường / Xã *"
                            value={ward}
                            onChange={(e) => {
                              setWard(e.target.value);
                              if (fieldErrors.ward) setFieldErrors((p) => ({ ...p, ward: '' }));
                            }}
                            required
                          />
                          {fieldErrors.ward && (
                            <div className="field-error">{fieldErrors.ward}</div>
                          )}
                        </div>
                        <div>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Tên đường *"
                            value={street}
                            onChange={(e) => {
                              setStreet(e.target.value);
                              if (fieldErrors.street) setFieldErrors((p) => ({ ...p, street: '' }));
                            }}
                            required
                          />
                          {fieldErrors.street && (
                            <div className="field-error">{fieldErrors.street}</div>
                          )}
                        </div>
                        <div>
                          <input
                            type="text"
                            className="form-input"
                            placeholder="Số nhà *"
                            value={houseNumber}
                            onChange={(e) => {
                              setHouseNumber(e.target.value);
                              if (fieldErrors.houseNumber) {
                                setFieldErrors((p) => ({ ...p, houseNumber: '' }));
                              }
                            }}
                            required
                          />
                          {fieldErrors.houseNumber && (
                            <div className="field-error">{fieldErrors.houseNumber}</div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="checkout-group">
                    <label htmlFor="paymentMethod" className="field-label">
                      Phương thức thanh toán
                    </label>
                    <select
                      id="paymentMethod"
                      className="form-select"
                      value={paymentMethod}
                      onChange={(e) => setPaymentMethod(e.target.value)}
                    >
                      <option value="COD">Thanh toán khi nhận hàng (COD)</option>
                      <option value="BANK_TRANSFER">Chuyển khoản ngân hàng</option>
                      <option value="MOMO">Ví điện tử MoMo</option>
                    </select>
                  </div>

                  <div className="checkout-group">
                    <label htmlFor="discountCode" className="field-label">
                      Mã giảm giá (nếu có)
                    </label>
                    <div className="promo-row">
                      <input
                        type="text"
                        id="discountCode"
                        className="form-input"
                        placeholder="VD: SALE10, GIAM200K..."
                        value={discountCode}
                        onChange={(e) => setDiscountCode(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handlePreviewDiscount();
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={handlePreviewDiscount}
                        className="btn btn-soft-primary"
                      >
                        Áp dụng
                      </button>
                    </div>

                    {discountError && (
                      <div className="discount-box discount-box--error">{discountError}</div>
                    )}

                    {promoFeedback && (
                      <div
                        className={`discount-box ${
                          hasDiscount ? 'discount-box--applied' : 'discount-box--neutral'
                        }`}
                      >
                        <strong>{promoFeedback}</strong>
                      </div>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="btn btn-primary btn-lg checkout-submit-btn"
                    disabled={submitting}
                  >
                    {submitting ? 'Đang xử lý đơn hàng...' : 'Xác nhận thanh toán'}
                  </button>
                </form>
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
