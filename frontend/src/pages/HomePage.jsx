import { useEffect, useState, useCallback } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Alert from '../components/Alert';
import productApi from '../api/productApi';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { formatVND, getImageUrl, getErrorMessage } from '../utils/format';

export default function HomePage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const { addToCart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const keywordParam = searchParams.get('keyword') || '';
  const sortParam = searchParams.get('sort') || '';

  const [keywordInput, setKeywordInput] = useState(keywordParam);
  const [products, setProducts] = useState([]);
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
      setProducts(res.data?.data || []);
    } catch (err) {
      setErrorMessage(getErrorMessage(err, 'Không thể tải danh sách sản phẩm.'));
    } finally {
      setLoading(false);
    }
  }, [keywordParam, sortParam]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts, isAdmin]);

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

  return (
    <div className="store-page">
      <Header />

      <div className="main-content">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '15px',
          }}
        >
          <h2 style={{ margin: 0 }}>Danh sách sản phẩm</h2>
          {(!isAuthenticated || !isAdmin) && (
            <Link
              to="/cart"
              style={{
                textDecoration: 'none',
                color: '#ff8c00',
                fontWeight: 'bold',
                fontSize: '18px',
              }}
            >
              🛒 Giỏ hàng của bạn
            </Link>
          )}
        </div>

        <div style={{ marginBottom: '20px' }}>
          <form
            onSubmit={handleSearchSubmit}
            style={{
              display: 'flex',
              gap: '10px',
              maxWidth: '750px',
              alignItems: 'center',
              flexWrap: 'wrap',
            }}
          >
            <input
              type="text"
              name="keyword"
              value={keywordInput}
              onChange={(e) => setKeywordInput(e.target.value)}
              placeholder="Tìm kiếm sản phẩm theo tên..."
              style={{
                flex: 1,
                minWidth: '200px',
                padding: '10px',
                border: '1px solid #ccc',
                borderRadius: '4px',
              }}
            />

            <select
              name="sort"
              value={sortParam}
              onChange={handleSortChange}
              style={{
                padding: '10px 12px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                background: '#fff',
                cursor: 'pointer',
                fontSize: '14px',
              }}
            >
              <option value="">-- Sắp xếp --</option>
              <option value="price_asc">Giá: Thấp → Cao</option>
              <option value="price_desc">Giá: Cao → Thấp</option>
            </select>

            <button
              type="submit"
              style={{
                padding: '10px 20px',
                backgroundColor: '#007bff',
                color: 'white',
                border: 'none',
                borderRadius: '4px',
                cursor: 'pointer',
              }}
            >
              Tìm kiếm
            </button>

            {(keywordParam || sortParam) && (
              <button
                type="button"
                onClick={handleClearFilter}
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#6c757d',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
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

        {isAdmin && (
          <div style={{ marginBottom: '15px', textAlign: 'left' }}>
            <Link to="/admin/products/add" className="btn-add">
              + Thêm sản phẩm mới
            </Link>
          </div>
        )}

        {loading ? (
          <p style={{ color: '#666', padding: '30px' }}>Đang tải sản phẩm...</p>
        ) : products.length === 0 ? (
          <p style={{ color: '#666', padding: '30px' }}>Không có sản phẩm nào.</p>
        ) : (
          <div
            className="product-grid"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))',
              gap: '20px',
            }}
          >
            {products.map((p) => {
              const outOfStock = (p.stockQuantity || 0) <= 0;
              return (
                <div
                  key={p._id}
                  className="product-card"
                  style={{
                    border: '1px solid #ddd',
                    borderRadius: '8px',
                    padding: '15px',
                    textAlign: 'center',
                    backgroundColor: '#fff',
                    boxShadow: '0 2px 5px rgba(0,0,0,0.05)',
                    position: 'relative',
                    ...(p.isDeleted ? { opacity: 0.55, filter: 'grayscale(40%)' } : {}),
                  }}
                >
                  {p.isDeleted && (
                    <div
                      style={{
                        backgroundColor: '#dc3545',
                        color: 'white',
                        fontSize: '11px',
                        fontWeight: 'bold',
                        padding: '3px 8px',
                        borderRadius: '4px',
                        display: 'inline-block',
                        marginBottom: '10px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                      }}
                    >
                      Đã ẩn với khách
                    </div>
                  )}

                  {p.image ? (
                    <img
                      src={getImageUrl(p.image)}
                      alt={p.productName}
                      style={{
                        maxWidth: '100%',
                        height: '200px',
                        objectFit: 'contain',
                        marginBottom: '15px',
                      }}
                    />
                  ) : (
                    <div
                      style={{
                        width: '100%',
                        height: '200px',
                        backgroundColor: '#f5f5f5',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '15px',
                        color: '#999',
                        borderRadius: '4px',
                      }}
                    >
                      Không có ảnh
                    </div>
                  )}

                  <h3
                    style={{
                      fontSize: '18px',
                      margin: '0 0 10px',
                      color: '#333',
                      height: '40px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    }}
                  >
                    {p.productName}
                  </h3>
                  <p style={{ color: '#666', margin: '0 0 5px', fontSize: '14px' }}>
                    Hãng: {p.brand}
                  </p>
                  <p
                    style={{
                      color: '#555',
                      margin: '0 0 10px',
                      fontSize: '13px',
                      height: '36px',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      lineHeight: 1.4,
                    }}
                    title={p.description}
                  >
                    Mô tả: {p.description}
                  </p>
                  <p
                    style={{
                      color: '#e44d26',
                      fontWeight: 'bold',
                      fontSize: '18px',
                      margin: '0 0 10px',
                    }}
                  >
                    {formatVND(p.price)}
                  </p>
                  <p
                    style={{
                      color: outOfStock ? '#dc3545' : '#666',
                      margin: '0 0 15px',
                      fontSize: '13px',
                      fontWeight: outOfStock ? 'bold' : 'normal',
                    }}
                  >
                    {outOfStock ? 'Hết hàng' : `Còn lại: ${p.stockQuantity}`}
                  </p>

                  <div className="product-actions">
                    {isAdmin ? (
                      <>
                        <div style={{ marginBottom: '8px', fontSize: '11px', color: '#999' }}>
                          ID: {p._id}
                        </div>
                        <Link
                          to={`/admin/products/edit/${p._id}`}
                          className="action-link edit-link"
                          style={{
                            display: 'inline-block',
                            padding: '6px 12px',
                            marginRight: '5px',
                          }}
                        >
                          Sửa
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p._id)}
                          className="action-link delete-link"
                          style={{
                            display: 'inline-block',
                            padding: '6px 12px',
                          }}
                        >
                          Xóa
                        </button>
                      </>
                    ) : outOfStock ? (
                      <button
                        type="button"
                        className="btn-add"
                        disabled
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          fontSize: '14px',
                          backgroundColor: '#cccccc',
                          color: '#666666',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'not-allowed',
                        }}
                      >
                        Thêm vào giỏ hàng
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleAddToCart(p._id)}
                        className="btn-add"
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          fontSize: '14px',
                          backgroundColor: '#007bff',
                          color: 'white',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                        }}
                      >
                        Thêm vào giỏ hàng
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
