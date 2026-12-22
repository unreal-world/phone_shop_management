import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Alert from '../components/Alert';
import productApi from '../api/productApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatNumber, formatVND, getImageUrl, getErrorMessage } from '../utils/format';

const PRICE_STEP = 100000;

export default function HomePage() {
  const { isAuthenticated, isAdmin, isStaff, isManager } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const keywordParam = searchParams.get('keyword') || '';
  const brandParam = searchParams.get('brand') || '';
  const sortParam = searchParams.get('sort') || '';
  const minPriceParam = searchParams.get('minPrice') || '';
  const maxPriceParam = searchParams.get('maxPrice') || '';

  const [keywordInput, setKeywordInput] = useState(keywordParam);
  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const hasLoadedRef = useRef(false);
  const [successMessage, setSuccessMessage] = useState(location.state?.successMessage || '');
  const [errorMessage, setErrorMessage] = useState(location.state?.errorMessage || '');

  const priceBounds = useMemo(() => {
    const source = allProducts.length > 0 ? allProducts : products;
    const prices = source
      .map((p) => Number(p.price))
      .filter((n) => Number.isFinite(n) && n >= 0);
    if (prices.length === 0) {
      return { min: 0, max: 50000000 };
    }
    const rawMin = Math.min(...prices);
    const rawMax = Math.max(...prices);
    const min = Math.floor(rawMin / PRICE_STEP) * PRICE_STEP;
    const max = Math.max(min + PRICE_STEP, Math.ceil(rawMax / PRICE_STEP) * PRICE_STEP);
    return { min, max };
  }, [allProducts, products]);

  const [priceRange, setPriceRange] = useState({
    min: minPriceParam !== '' ? Number(minPriceParam) : 0,
    max: maxPriceParam !== '' ? Number(maxPriceParam) : 50000000,
  });

  useEffect(() => {
    const nextMin =
      minPriceParam !== '' && Number.isFinite(Number(minPriceParam))
        ? Math.max(priceBounds.min, Math.min(Number(minPriceParam), priceBounds.max))
        : priceBounds.min;
    const nextMax =
      maxPriceParam !== '' && Number.isFinite(Number(maxPriceParam))
        ? Math.min(priceBounds.max, Math.max(Number(maxPriceParam), nextMin))
        : priceBounds.max;
    setPriceRange({ min: nextMin, max: nextMax });
  }, [priceBounds.min, priceBounds.max, minPriceParam, maxPriceParam]);

  useEffect(() => {
    setKeywordInput(keywordParam);
  }, [keywordParam]);

  useEffect(() => {
    const trimmed = keywordInput.trim();
    if (trimmed === keywordParam) return;

    const timer = setTimeout(() => {
      const next = {};
      if (trimmed) next.keyword = trimmed;
      if (brandParam.trim()) next.brand = brandParam.trim();
      if (sortParam) next.sort = sortParam;
      if (minPriceParam) next.minPrice = minPriceParam;
      if (maxPriceParam) next.maxPrice = maxPriceParam;
      setSearchParams(next, { replace: true });
    }, 200);

    return () => clearTimeout(timer);
  }, [keywordInput, keywordParam, brandParam, sortParam, minPriceParam, maxPriceParam, setSearchParams]);

  useEffect(() => {
    const isDefaultMin = priceRange.min <= priceBounds.min;
    const isDefaultMax = priceRange.max >= priceBounds.max;
    const targetMinStr = isDefaultMin ? '' : String(priceRange.min);
    const targetMaxStr = isDefaultMax ? '' : String(priceRange.max);

    if (targetMinStr === minPriceParam && targetMaxStr === maxPriceParam) return;

    const timer = setTimeout(() => {
      const next = {};
      if (keywordInput.trim()) next.keyword = keywordInput.trim();
      if (brandParam.trim()) next.brand = brandParam.trim();
      if (sortParam) next.sort = sortParam;
      if (targetMinStr) next.minPrice = targetMinStr;
      if (targetMaxStr) next.maxPrice = targetMaxStr;
      setSearchParams(next, { replace: true });
    }, 180);

    return () => clearTimeout(timer);
  }, [
    priceRange.min,
    priceRange.max,
    priceBounds.min,
    priceBounds.max,
    minPriceParam,
    maxPriceParam,
    keywordInput,
    brandParam,
    sortParam,
    setSearchParams,
  ]);

  useEffect(() => {
    if (location.state?.successMessage || location.state?.errorMessage) {
      setSuccessMessage(location.state.successMessage || '');
      setErrorMessage(location.state.errorMessage || '');
      navigate(location.pathname + location.search, { replace: true, state: {} });
    }
  }, [location, navigate]);

  const fetchProducts = useCallback(async () => {
    if (!hasLoadedRef.current) {
      setLoading(true);
    }
    try {
      const params = {};
      if (keywordParam.trim()) params.keyword = keywordParam.trim();
      if (brandParam.trim()) params.brand = brandParam.trim();
      if (minPriceParam) params.minPrice = minPriceParam;
      if (maxPriceParam) params.maxPrice = maxPriceParam;
      if (sortParam) params.sort = sortParam;
      const res = await productApi.getAll(params);
      const list = res.data?.data || [];
      setProducts(list);
      hasLoadedRef.current = true;
      if (
        !keywordParam.trim() &&
        !brandParam.trim() &&
        !minPriceParam &&
        !maxPriceParam &&
        !sortParam
      ) {
        setAllProducts(list);
      }
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể tải danh sách sản phẩm.'));
    } finally {
      setLoading(false);
    }
  }, [keywordParam, brandParam, minPriceParam, maxPriceParam, sortParam]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts, isManager]);

  useEffect(() => {
    if (
      !keywordParam.trim() &&
      !brandParam.trim() &&
      !minPriceParam &&
      !maxPriceParam &&
      !sortParam
    ) {
      return;
    }
    let active = true;
    productApi
      .getAll({})
      .then((res) => {
        if (!active) return;
        setAllProducts(res.data?.data || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [keywordParam, brandParam, minPriceParam, maxPriceParam, sortParam, isManager]);

  const brandOptions = useMemo(() => {
    const source = allProducts.length > 0 ? allProducts : products;
    const countMap = new Map();
    for (const p of source) {
      const name = (p.brand || '').trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (!countMap.has(key)) {
        countMap.set(key, { name, count: 0 });
      }
      countMap.get(key).count += 1;
    }
    return Array.from(countMap.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi')
    );
  }, [allProducts, products]);

  const totalCatalogCount = allProducts.length > 0 ? allProducts.length : products.length;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const next = {};
    if (keywordInput.trim()) next.keyword = keywordInput.trim();
    if (brandParam.trim()) next.brand = brandParam.trim();
    if (sortParam) next.sort = sortParam;
    if (minPriceParam) next.minPrice = minPriceParam;
    if (maxPriceParam) next.maxPrice = maxPriceParam;
    setSearchParams(next);
  };

  const handleBrandSelect = (brandName) => {
    const next = {};
    if (keywordInput.trim()) next.keyword = keywordInput.trim();
    const isSame = brandParam.toLowerCase() === brandName.toLowerCase();
    if (brandName && !isSame) next.brand = brandName;
    if (sortParam) next.sort = sortParam;
    if (minPriceParam) next.minPrice = minPriceParam;
    if (maxPriceParam) next.maxPrice = maxPriceParam;
    setSearchParams(next);
  };

  const handleSortChange = (e) => {
    const newSort = e.target.value;
    const next = {};
    if (keywordInput.trim()) next.keyword = keywordInput.trim();
    if (brandParam.trim()) next.brand = brandParam.trim();
    if (newSort) next.sort = newSort;
    if (minPriceParam) next.minPrice = minPriceParam;
    if (maxPriceParam) next.maxPrice = maxPriceParam;
    setSearchParams(next);
  };

  const handleMinSliderChange = (e) => {
    const value = Math.min(Number(e.target.value), priceRange.max);
    setPriceRange((prev) => ({ ...prev, min: value }));
  };

  const handleMaxSliderChange = (e) => {
    const value = Math.max(Number(e.target.value), priceRange.min);
    setPriceRange((prev) => ({ ...prev, max: value }));
  };

  const handleResetPrice = () => {
    setPriceRange({ min: priceBounds.min, max: priceBounds.max });
    const next = {};
    if (keywordInput.trim()) next.keyword = keywordInput.trim();
    if (brandParam.trim()) next.brand = brandParam.trim();
    if (sortParam) next.sort = sortParam;
    setSearchParams(next, { replace: true });
  };

  const handleClearFilter = () => {
    setKeywordInput('');
    setPriceRange({ min: priceBounds.min, max: priceBounds.max });
    setSearchParams({});
  };

  const handleAddToCart = async (productId) => {
    setSuccessMessage('');
    setErrorMessage('');

    if (!isAuthenticated) {
      navigate('/login', {
        state: {
          errorMessage: 'Vui lòng đăng nhập để thực hiện thêm sản phẩm vào giỏ hàng.',
        },
      });
      return;
    }

    try {
      const res = await addToCart(productId, 1);
      setSuccessMessage(res?.message || 'Đã thêm sản phẩm vào giỏ hàng thành công!');
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể thêm sản phẩm vào giỏ hàng.'));
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Bạn có chắc chắn muốn xóa sản phẩm này?')) return;
    setSuccessMessage('');
    setErrorMessage('');
    try {
      const res = await productApi.remove(productId);
      setSuccessMessage(res.data?.message || 'Đã xóa sản phẩm thành công!');
      fetchProducts();
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể xóa sản phẩm.'));
    }
  };

  const showcaseSource = allProducts.length > 0 ? allProducts : products;
  const showcasePhones = showcaseSource.filter((p) => !p.isDeleted && p.image).slice(0, 3);
  const isPriceFiltered =
    priceRange.min > priceBounds.min || priceRange.max < priceBounds.max;
  const hasActiveFilter = Boolean(
    keywordParam || brandParam || sortParam || minPriceParam || maxPriceParam
  );
  const priceSpan = Math.max(1, priceBounds.max - priceBounds.min);
  const minPercent = ((priceRange.min - priceBounds.min) / priceSpan) * 100;
  const maxPercent = ((priceRange.max - priceBounds.min) / priceSpan) * 100;

  return (
    <div className="app-shell">
      <Header />

      <main className="page-container home-page-container">
        <section className="hero-banner">
          <div className="hero-content">
            <h1 className="hero-title" style={{ margin: 0 }}>
              {isAdmin
                ? 'Quản lý kho điện thoại PhoneStore'
                : isStaff
                ? 'Theo dõi sản phẩm & tồn kho PhoneStore'
                : 'Khám phá smartphone mới nhất tại PhoneStore'}
            </h1>
          </div>

          {showcasePhones.length > 0 && (
            <div className="hero-showcase" aria-label="Các mẫu điện thoại mới nhất">
              {showcasePhones.map((phone, idx) => (
                <div
                  key={phone._id}
                  className={`hero-phone-card${idx === 1 ? ' hero-phone-card--featured' : ''}`}
                  title={phone.productName}
                >
                  <div className="hero-phone-img-wrap">
                    <img src={getImageUrl(phone.image)} alt={phone.productName} />
                  </div>
                  <span className="hero-phone-name">{phone.productName}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="catalog-toolbar" aria-label="Tìm kiếm và bộ lọc">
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
                placeholder="Tìm kiếm sản phẩm theo tên..."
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
              <option value="price_asc">Giá: Thấp → Cao</option>
              <option value="price_desc">Giá: Cao → Thấp</option>
            </select>
          </form>

          {isAdmin && (
            <Link to="/admin/products/add" className="btn btn-primary">
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Thêm sản phẩm mới</span>
            </Link>
          )}
        </section>

        <Alert type="success" message={successMessage} onClose={() => setSuccessMessage('')} />
        <Alert type="error" message={errorMessage} onClose={() => setErrorMessage('')} />

        <div className="catalog-layout">
          <div className="brand-sidebar-rail">
            <div className="sidebar-stack">
              <aside className="brand-sidebar" aria-label="Lọc theo hãng điện thoại">
                <div className="brand-sidebar-head">
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
                  </svg>
                  <span>Hãng điện thoại</span>
                </div>

                <div className="brand-filter-list">
                  <button
                    type="button"
                    className={`brand-filter-btn${!brandParam ? ' brand-filter-btn--active' : ''}`}
                    onClick={() => handleBrandSelect('')}
                  >
                    <span>Tất cả hãng</span>
                    <span className="brand-filter-count">{totalCatalogCount}</span>
                  </button>

                  {brandOptions.map((item) => {
                    const active = brandParam.toLowerCase() === item.name.toLowerCase();
                    return (
                      <button
                        key={item.name}
                        type="button"
                        className={`brand-filter-btn${active ? ' brand-filter-btn--active' : ''}`}
                        onClick={() => handleBrandSelect(item.name)}
                      >
                        <span>{item.name}</span>
                        <span className="brand-filter-count">{item.count}</span>
                      </button>
                    );
                  })}
                </div>
              </aside>

              <aside className="price-sidebar" aria-label="Lọc theo khoảng giá">
                <div className="price-sidebar-head">
                  <div className="price-sidebar-title">
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <line x1="12" y1="1" x2="12" y2="23" />
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                    </svg>
                    <span>Khoảng giá</span>
                  </div>
                  {isPriceFiltered && (
                    <button
                      type="button"
                      className="price-reset-btn"
                      onClick={handleResetPrice}
                    >
                      Đặt lại
                    </button>
                  )}
                </div>

                <div className="price-values">
                  <div className="price-value-box">
                    <span className="price-value-label">Từ</span>
                    <span className="price-value-num">{formatNumber(priceRange.min)}đ</span>
                  </div>
                  <div className="price-value-box">
                    <span className="price-value-label">Đến</span>
                    <span className="price-value-num">{formatNumber(priceRange.max)}đ</span>
                  </div>
                </div>

                <div className="dual-range-slider">
                  <div className="dual-range-track" />
                  <div
                    className="dual-range-fill"
                    style={{
                      left: `${minPercent}%`,
                      width: `${Math.max(0, maxPercent - minPercent)}%`,
                    }}
                  />
                  <input
                    type="range"
                    min={priceBounds.min}
                    max={priceBounds.max}
                    step={PRICE_STEP}
                    value={priceRange.min}
                    onChange={handleMinSliderChange}
                    className="dual-range-input"
                    style={{ zIndex: priceRange.min > priceBounds.max - PRICE_STEP * 2 ? 5 : 3 }}
                    aria-label="Giá tối thiểu"
                  />
                  <input
                    type="range"
                    min={priceBounds.min}
                    max={priceBounds.max}
                    step={PRICE_STEP}
                    value={priceRange.max}
                    onChange={handleMaxSliderChange}
                    className="dual-range-input"
                    style={{ zIndex: 4 }}
                    aria-label="Giá tối đa"
                  />
                </div>
              </aside>
            </div>
          </div>

          <div className="catalog-main">
            {loading ? (
              <div className="loading-state">
                <div className="spinner" />
                <span>Đang tải danh sách sản phẩm...</span>
              </div>
            ) : products.length === 0 ? (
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
                    <circle cx="11" cy="11" r="8" />
                    <line x1="21" y1="21" x2="16.65" y2="16.65" />
                  </svg>
                </div>
                <h3>Không tìm thấy sản phẩm nào</h3>
                <p>
                  {hasActiveFilter
                    ? 'Không có sản phẩm nào phù hợp với điều kiện lọc hiện tại.'
                    : 'Danh sách sản phẩm hiện đang trống.'}
                </p>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleClearFilter}
                    className="btn btn-soft-primary"
                  >
                    Xem tất cả sản phẩm
                  </button>
                )}
              </div>
            ) : (
              <div className="product-grid">
            {products.map((p) => {
              const outOfStock = (p.stockQuantity || 0) <= 0;
              return (
                <article
                  key={p._id}
                  className={`product-card${p.isDeleted ? ' product-card--deleted' : ''}`}
                >
                  <div className="product-image-wrap">
                    <div className="product-floating-badges">
                      {p.brand ? <span className="brand-pill">{p.brand}</span> : <span />}
                      {p.isDeleted && <span className="deleted-pill">Đã ẩn với khách</span>}
                    </div>

                    {p.image ? (
                      <img src={getImageUrl(p.image)} alt={p.productName} loading="lazy" />
                    ) : (
                      <div className="product-no-image">
                        <svg
                          width="32"
                          height="32"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                        >
                          <rect x="3" y="3" width="18" height="18" rx="2" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <polyline points="21 15 16 10 5 21" />
                        </svg>
                        <span>Không có ảnh</span>
                      </div>
                    )}
                  </div>

                  <div className="product-card-body">
                    <h3 className="product-title" title={p.productName}>
                      {p.productName}
                    </h3>
                    <p className="product-desc" title={p.description}>
                      {p.description}
                    </p>

                    <div className="product-price-row">
                      <span className="product-price">{formatVND(p.price)}</span>
                      <span className={`stock-pill${outOfStock ? ' stock-pill--out' : ''}`}>
                        {outOfStock ? 'Hết hàng' : `Còn ${p.stockQuantity}`}
                      </span>
                    </div>

                    {isManager && <div className="product-admin-id">ID: {p._id}</div>}

                    {!isStaff && (
                      <div className="product-actions">
                        {isAdmin ? (
                          <>
                            <Link
                              to={`/admin/products/edit/${p._id}`}
                              className="btn btn-soft-primary btn-sm"
                            >
                              Sửa
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p._id)}
                              className="btn btn-soft-danger btn-sm"
                            >
                              Xóa
                            </button>
                          </>
                        ) : outOfStock ? (
                          <button type="button" className="btn btn-secondary" disabled>
                            Tạm hết hàng
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAddToCart(p._id)}
                            className="btn btn-primary"
                          >
                            <svg
                              width="16"
                              height="16"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <circle cx="9" cy="21" r="1" />
                              <circle cx="20" cy="21" r="1" />
                              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                            </svg>
                            <span>Thêm vào giỏ hàng</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
