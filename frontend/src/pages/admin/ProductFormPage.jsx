import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Header from '../../components/Header';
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
  const [previewUrl, setPreviewUrl] = useState('');
  const [imageError, setImageError] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!isAdd);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!imageFile) {
      setPreviewUrl('');
      return;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setPreviewUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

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

  const shownImage = previewUrl || (currentImage ? getImageUrl(currentImage) : '');

  return (
    <div className="app-shell">
      <Header />

      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">{isAdd ? 'Thêm sản phẩm mới' : 'Cập nhật sản phẩm'}</h1>
            <p className="page-subtitle">
              {isAdd
                ? 'Điền thông tin chi tiết để đưa sản phẩm mới lên cửa hàng'
                : 'Chỉnh sửa thông tin, giá bán, tồn kho hoặc hình ảnh sản phẩm'}
            </p>
          </div>
          <Link to="/" className="back-link">
            ← Quay lại danh sách
          </Link>
        </div>

        <div className="product-form-card">
          <div className="product-form-header">
            <h2>{isAdd ? 'Thông tin sản phẩm mới' : `Chỉnh sửa: ${form.productName || 'Sản phẩm'}`}</h2>
            <p>Các trường có dấu * là bắt buộc</p>
          </div>

          <div className="product-form-body">
            <Alert type="error" message={error} onClose={() => setError('')} />

            {loading ? (
              <div className="loading-state" style={{ padding: '32px 0' }}>
                <div className="spinner" />
                <span>Đang tải thông tin sản phẩm...</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="product-form-grid">
                  <div className="product-form-full">
                    <label htmlFor="productName" className="field-label">
                      Tên sản phẩm <span className="field-required">*</span>
                    </label>
                    <input
                      type="text"
                      id="productName"
                      name="productName"
                      className="form-input"
                      value={form.productName}
                      onChange={handleChange}
                      placeholder="VD: iPhone 15 Pro Max 256GB"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="brand" className="field-label">
                      Hãng sản xuất <span className="field-required">*</span>
                    </label>
                    <input
                      type="text"
                      id="brand"
                      name="brand"
                      className="form-input"
                      value={form.brand}
                      onChange={handleChange}
                      placeholder="VD: Apple, Samsung, Xiaomi..."
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="stockQuantity" className="field-label">
                      Số lượng tồn kho <span className="field-required">*</span>
                    </label>
                    <input
                      type="number"
                      id="stockQuantity"
                      name="stockQuantity"
                      className="form-input"
                      min="0"
                      value={form.stockQuantity}
                      onChange={handleChange}
                      placeholder="Nhập số lượng trong kho"
                      required
                    />
                  </div>

                  <div className="product-form-full">
                    <label htmlFor="price" className="field-label">
                      Giá bán (VNĐ) <span className="field-required">*</span>
                    </label>
                    <input
                      type="number"
                      id="price"
                      name="price"
                      className="form-input"
                      step="0.01"
                      min="0"
                      value={form.price}
                      onChange={handleChange}
                      placeholder="Nhập giá bán (VD: 19990000)"
                      required
                    />
                  </div>

                  <div className="product-form-full">
                    <label htmlFor="description" className="field-label">
                      Mô tả sản phẩm <span className="field-required">*</span>
                    </label>
                    <textarea
                      id="description"
                      name="description"
                      className="form-textarea"
                      rows="4"
                      value={form.description}
                      onChange={handleChange}
                      placeholder="Nhập mô tả cấu hình, màn hình, camera, pin..."
                      required
                    />
                  </div>

                  <div className="product-form-full">
                    <label htmlFor="productImage" className="field-label">
                      Hình ảnh sản phẩm {isAdd && <span className="field-required">*</span>}
                    </label>
                    <div className="upload-dropzone">
                      <input
                        type="file"
                        id="productImage"
                        name="productImage"
                        accept="image/*"
                        onChange={handleFileChange}
                        required={isAdd}
                      />
                      {!isAdd && (
                        <p className="field-hint" style={{ marginBottom: 0 }}>
                          Để trống nếu không muốn thay đổi hình ảnh hiện tại (tối đa 2MB).
                        </p>
                      )}
                      {shownImage && (
                        <div className="image-preview-box">
                          <img src={shownImage} alt={form.productName || 'Xem trước'} />
                          <div className="image-preview-meta">
                            <strong>{imageFile ? imageFile.name : 'Hình ảnh hiện tại'}</strong>
                            <span>
                              {imageFile
                                ? `${Math.round(imageFile.size / 1024)} KB`
                                : 'Đang sử dụng cho sản phẩm này'}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                    {imageError && <div className="field-error">{imageError}</div>}
                  </div>
                </div>

                <div className="product-form-actions">
                  <Link to="/" className="btn btn-secondary">
                    Hủy
                  </Link>
                  <button type="submit" className="btn btn-primary btn-lg" disabled={submitting}>
                    {submitting
                      ? 'Đang lưu...'
                      : isAdd
                      ? 'Thêm sản phẩm'
                      : 'Lưu thay đổi'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
