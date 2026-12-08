import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Alert from '../../components/Alert';
import productApi from '../../api/productApi';
import { getImageUrl, getErrorMessage } from '../../utils/format';

export default function ProductFormPage() {
  const { id } = useParams();
  const isAdd = !id;
  const navigate = useNavigate();

  const [form, setForm] = useState({
    productName: '',
    brand: '',
    price: '',
    description: '',
    stockQuantity: '',
  });
  const [currentImage, setCurrentImage] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [imageError, setImageError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!isAdd);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isAdd) {
      setLoading(false);
      return;
    }

    let active = true;
    const loadProduct = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await productApi.getById(id);
        const p = res.data?.data;
        if (active && p) {
          setForm({
            productName: p.productName || '',
            brand: p.brand || '',
            price: p.price !== undefined ? String(p.price) : '',
            description: p.description || '',
            stockQuantity: p.stockQuantity !== undefined ? String(p.stockQuantity) : '',
          });
          setCurrentImage(p.image || '');
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Không thể tải thông tin sản phẩm!'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadProduct();
    return () => {
      active = false;
    };
  }, [id, isAdd]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setImageFile(file);
    if (file && imageError) {
      setImageError('');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setImageError('');

    if (!form.productName.trim()) {
      setError('Tên sản phẩm không được để trống!');
      return;
    }
    if (!form.brand.trim()) {
      setError('Hãng sản xuất không được để trống!');
      return;
    }
    if (!form.description.trim()) {
      setError('Mô tả sản phẩm không được để trống!');
      return;
    }
    if (isAdd && !imageFile) {
      setImageError('Vui lòng chọn hình ảnh sản phẩm!');
      return;
    }

    const formData = new FormData();
    formData.append('productName', form.productName.trim());
    formData.append('brand', form.brand.trim());
    formData.append('price', form.price);
    formData.append('description', form.description.trim());
    formData.append('stockQuantity', form.stockQuantity);
    if (imageFile) {
      formData.append('productImage', imageFile);
    }

    setSubmitting(true);
    try {
      const res = isAdd
        ? await productApi.create(formData)
        : await productApi.update(id, formData);

      navigate('/', {
        replace: true,
        state: {
          successMessage:
            res.data?.message || (isAdd ? 'Thêm sản phẩm thành công!' : 'Cập nhật sản phẩm thành công!'),
        },
      });
    } catch (err) {
      setError(getErrorMessage(err, 'Lưu sản phẩm thất bại!'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="product-form-container">
        <h2>{isAdd ? '➕ Thêm sản phẩm mới' : '🛠️ Cập nhật sản phẩm'}</h2>

        <Alert type="error" message={error} variant="auth" />

        {loading ? (
          <p className="subtitle">Đang tải thông tin sản phẩm...</p>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="productName">
                Tên sản phẩm <span className="required">*</span>
              </label>
              <input
                type="text"
                id="productName"
                name="productName"
                value={form.productName}
                onChange={handleChange}
                placeholder="Nhập tên sản phẩm"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="brand">
                Hãng sản xuất <span className="required">*</span>
              </label>
              <input
                type="text"
                id="brand"
                name="brand"
                value={form.brand}
                onChange={handleChange}
                placeholder="Nhập hãng sản xuất (VD: Apple, Samsung...)"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="price">
                Giá bán (VNĐ) <span className="required">*</span>
              </label>
              <input
                type="number"
                id="price"
                name="price"
                step="0.01"
                min="0"
                value={form.price}
                onChange={handleChange}
                placeholder="Nhập giá bán"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="description">
                Mô tả sản phẩm <span className="required">*</span>
              </label>
              <textarea
                id="description"
                name="description"
                rows="4"
                value={form.description}
                onChange={handleChange}
                placeholder="Nhập mô tả chi tiết sản phẩm..."
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="stockQuantity">
                Số lượng tồn kho <span className="required">*</span>
              </label>
              <input
                type="number"
                id="stockQuantity"
                name="stockQuantity"
                min="0"
                value={form.stockQuantity}
                onChange={handleChange}
                placeholder="Nhập số lượng trong kho"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="productImage">
                Hình ảnh sản phẩm {isAdd && <span className="required">*</span>}
              </label>
              <input
                type="file"
                id="productImage"
                name="productImage"
                accept="image/*"
                onChange={handleFileChange}
                required={isAdd}
              />
              {!isAdd && (
                <>
                  <p
                    className="hint-text"
                    style={{ color: 'rgba(255, 255, 255, 0.5)', fontSize: '13px', marginTop: '5px' }}
                  >
                    (Để trống nếu không muốn thay đổi ảnh hiện tại)
                  </p>
                  {currentImage && (
                    <div style={{ marginTop: '10px', textAlign: 'center' }}>
                      <img
                        src={getImageUrl(currentImage)}
                        alt={form.productName}
                        style={{
                          maxHeight: '120px',
                          objectFit: 'contain',
                          borderRadius: '8px',
                          background: '#fff',
                          padding: '6px',
                        }}
                      />
                    </div>
                  )}
                </>
              )}
              {imageError && <div className="client-error">{imageError}</div>}
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-save" disabled={submitting}>
                {submitting
                  ? 'Đang lưu...'
                  : isAdd
                  ? '💾 Thêm sản phẩm'
                  : '💾 Lưu thay đổi'}
              </button>
              <Link to="/" className="btn-cancel">
                ← Hủy
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
