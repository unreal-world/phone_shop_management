import { useEffect, useState, useCallback } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Alert from '../components/Alert';
import productApi from '../api/productApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatVND, getImageUrl, getErrorMessage } from '../utils/format';

export default function HomePage() {
  const { isAuthenticated, isAdmin, isStaff, isManager } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const keywordParam = searchParams.get('keyword') || '';
  const sortParam = searchParams.get('sort') || '';

  const [keywordInput, setKeywordInput] = useState(keywordParam);
  const [products, setProducts] = useState([]);
  const [latestPhones, setLatestPhones] = useState([]);
  const [loading, setLoading] = useState(true);
  const [successMessage, setSuccessMessage] = useState(location.state?.successMessage || '');
  const [errorMessage, setErrorMessage] = useState(location.state?.errorMessage || '');

  useEffect(() => {
    setKeywordInput(keywordParam);
  }, [keywordParam]);

  useEffect(() => {
    if (location.state?.successMessage || location.state?.errorMessage) {
      setSuccessMessage(location.state.successMessage || '');
      setErrorMessage(location.state.errorMessage || '');
      navigate(location.pathname + location.search, { replace: true, state: {} });
    }
  }, [location, navigate]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (keywordParam.trim()) params.keyword = keywordParam.trim();
      if (sortParam) params.sort = sortParam;
      const res = await productApi.getAll(params);
      const list = res.data?.data || [];
      setProducts(list);
      if (!keywordParam.trim() && !sortParam) {
        setLatestPhones(list.filter((p) => !p.isDeleted && p.image).slice(0, 3));
      }
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể tải danh sách sản phẩm.'));
    } finally {
      setLoading(false);
    }
  }, [keywordParam, sortParam]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts, isManager]);

  useEffect(() => {
    if (!keywordParam.trim() && !sortParam) return;
    let active = true;
    productApi
      .getAll({})
      .then((res) => {
        if (!active) return;
        const list = res.data?.data || [];
        setLatestPhones(list.filter((p) => !p.isDeleted && p.image).slice(0, 3));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [keywordParam, sortParam, isManager]);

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

  const showcasePhones =
    latestPhones.length > 0
      ? latestPhones
      : products.filter((p) => !p.isDeleted && p.image).slice(0, 3);

  return (
    <div className="app-shell">
      <Header />

      <main className="page-container">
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

            <button type="submit" className="btn btn-primary">
              Tìm kiếm
            </button>

            {(keywordParam || sortParam) && (
              <button type="button" onClick={handleClearFilter} className="btn btn-secondary">
                Xóa lọc
              </button>
            )}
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
              {keywordParam
                ? `Không có sản phẩm nào phù hợp với từ khóa "${keywordParam}".`
                : 'Danh sách sản phẩm hiện đang trống.'}
            </p>
            {(keywordParam || sortParam) && (
              <button type="button" onClick={handleClearFilter} className="btn btn-soft-primary">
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
      </main>
    </div>
  );
}
