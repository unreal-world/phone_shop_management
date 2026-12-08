import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import statisticsApi from '../../api/statisticsApi';
import { formatNumber, getErrorMessage } from '../../utils/format';

const EMPTY_STATS = {
  totalOrders: 0,
  totalRevenue: 0,
  totalProductsStock: 0,
  totalProductTypes: 0,
  processingCount: 0,
  deliveringCount: 0,
  deliveredCount: 0,
  cancelledCount: 0,
  processingRevenue: 0,
  deliveringRevenue: 0,
  deliveredRevenue: 0,
  cancelledRevenue: 0,
};

const extractFilename = (headers, fallback) => {
  const disposition = headers?.['content-disposition'] || '';
  const match = disposition.match(/filename="([^"]+)"/i);
  return match ? match[1] : fallback;
};

const triggerBlobDownload = (blobData, filename, mimeType) => {
  const blob = new Blob([blobData], { type: mimeType });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

function StatusDoughnutChart({ stats }) {
  const segments = [
    { label: 'Chờ xử lý', count: stats.processingCount, color: '#06b6d4' },
    { label: 'Đang giao', count: stats.deliveringCount, color: '#f59e0b' },
    { label: 'Đã giao', count: stats.deliveredCount, color: '#10b981' },
    { label: 'Đã hủy', count: stats.cancelledCount, color: '#ef4444' },
  ];

  const total = segments.reduce((sum, s) => sum + s.count, 0);
  const radius = 80;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
      <svg viewBox="0 0 220 220" width="220" height="220" role="img" aria-label="Biểu đồ trạng thái đơn">
        {total === 0 ? (
          <circle
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke="rgba(255, 255, 255, 0.12)"
            strokeWidth="32"
          />
        ) : (
          segments.map((seg) => {
            if (seg.count <= 0) return null;
            const fraction = seg.count / total;
            const segLength = fraction * circumference;
            const offset = cumulativeOffset;
            cumulativeOffset += segLength;
            const pct = (fraction * 100).toFixed(1);

            return (
              <circle
                key={seg.label}
                cx="110"
                cy="110"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="32"
                strokeDasharray={`${segLength} ${circumference - segLength}`}
                strokeDashoffset={-offset}
                transform="rotate(-90 110 110)"
              >
                <title>{`${seg.label}: ${seg.count} đơn (${pct}%)`}</title>
              </circle>
            );
          })
        )}
        <text
          x="110"
          y="106"
          textAnchor="middle"
          fill="#f8fafc"
          fontSize="24"
          fontWeight="700"
        >
          {total}
        </text>
        <text x="110" y="126" textAnchor="middle" fill="#94a3b8" fontSize="12">
          {total === 0 ? 'Chưa có đơn' : 'Tổng đơn'}
        </text>
      </svg>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '12px 18px',
          marginTop: '18px',
          fontSize: '12px',
          color: '#f8fafc',
        }}
      >
        {total === 0 ? (
          <span style={{ color: '#94a3b8' }}>Không có dữ liệu</span>
        ) : (
          segments.map((seg) => {
            const pct = ((seg.count / total) * 100).toFixed(1);
            return (
              <div key={seg.label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '2px',
                    backgroundColor: seg.color,
                    display: 'inline-block',
                  }}
                />
                <span>
                  {seg.label}: {pct}%
                </span>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function StatisticsPage() {
  const [stats, setStats] = useState(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState('');

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      setLoading(true);
      try {
        const res = await statisticsApi.getStatistics();
        if (active && res.data?.data) {
          setStats(res.data.data);
        }
      } catch (err) {
        if (active) {
          setError(getErrorMessage(err, 'Không thể tải dữ liệu thống kê.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };
    loadStats();
    return () => {
      active = false;
    };
  }, []);

  const handleExportExcel = async () => {
    setError('');
    setExporting('excel');
    try {
      const res = await statisticsApi.exportExcel();
      const filename = extractFilename(
        res.headers,
        `Bao_Cao_Thong_Ke_Cua_Hang_${Date.now()}.csv`
      );
      triggerBlobDownload(res.data, filename, 'text/csv; charset=UTF-8');
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể xuất báo cáo Excel!'));
    } finally {
      setExporting('');
    }
  };

  const handleExportPdf = async () => {
    setError('');
    setExporting('pdf');
    try {
      const res = await statisticsApi.exportPdf();
      const filename = extractFilename(
        res.headers,
        `Bao_Cao_Thong_Ke_Cua_Hang_${Date.now()}.html`
      );
      triggerBlobDownload(res.data, filename, 'text/html; charset=UTF-8');
    } catch (err) {
      setError(getErrorMessage(err, 'Không thể xuất báo cáo PDF!'));
    } finally {
      setExporting('');
    }
  };

  const totalStatusCount =
    stats.processingCount + stats.deliveringCount + stats.deliveredCount + stats.cancelledCount;
  const pct = (n) => (totalStatusCount > 0 ? ((n * 100) / totalStatusCount).toFixed(1) : '0.0');

  return (
    <div className="statistics-page">
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h2>Bảng thống kê hoạt động</h2>
          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exporting === 'excel'}
              className="btn-back btn-export-excel"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--color-success)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ marginRight: '8px' }}
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              {exporting === 'excel' ? 'Đang xuất...' : 'Xuất Excel'}
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exporting === 'pdf'}
              className="btn-back btn-export-pdf"
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--color-danger)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ marginRight: '8px' }}
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              {exporting === 'pdf' ? 'Đang xuất...' : 'Xuất PDF'}
            </button>

            <Link to="/" className="btn-back">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ marginRight: '8px' }}
              >
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              Quay lại trang chủ
            </Link>
          </div>
        </div>

        {error && (
          <div
            style={{
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              color: '#fca5a5',
              padding: '12px 16px',
              borderRadius: '10px',
              marginBottom: '20px',
            }}
          >
            {error}
          </div>
        )}

        {loading ? (
          <p style={{ color: '#94a3b8', textAlign: 'center', padding: '40px' }}>
            Đang tải dữ liệu thống kê...
          </p>
        ) : (
          <>
            <div className="metrics-grid">
              <div className="metric-card card-revenue">
                <div className="metric-title">Tổng Doanh Thu</div>
                <div className="metric-value">
                  {formatNumber(stats.totalRevenue)}{' '}
                  <span style={{ fontSize: '1.2rem', fontWeight: 500, color: 'var(--color-success)' }}>
                    VNĐ
                  </span>
                </div>
                <div className="metric-subtitle">Không bao gồm đơn hàng bị hủy</div>
              </div>

              <div className="metric-card card-orders">
                <div className="metric-title">Tổng Đơn Hàng</div>
                <div className="metric-value">{stats.totalOrders}</div>
                <div className="metric-subtitle">Đơn đặt hàng trên hệ thống</div>
              </div>

              <div className="metric-card card-types">
                <div className="metric-title">Mẫu Sản Phẩm</div>
                <div className="metric-value">{stats.totalProductTypes}</div>
                <div className="metric-subtitle">Các mẫu điện thoại trong danh mục</div>
              </div>

              <div className="metric-card card-stock">
                <div className="metric-title">Số Lượng Trong Kho</div>
                <div className="metric-value">{formatNumber(stats.totalProductsStock)}</div>
                <div className="metric-subtitle">Tổng số sản phẩm còn lại</div>
              </div>
            </div>

            <div className="dashboard-details">
              <div className="panel">
                <h3>Trạng thái đơn hàng</h3>
                <div className="status-list">
                  <div className="status-item">
                    <div className="status-label">
                      <span className="status-dot dot-processing" />
                      <span className="status-name">Chờ xử lý (Processing)</span>
                    </div>
                    <div className="status-value">
                      <div className="status-count">
                        {stats.processingCount} đơn hàng
                        <span style={{ fontSize: '0.95rem', color: 'var(--color-info)', marginLeft: '5px' }}>
                          ({pct(stats.processingCount)}%)
                        </span>
                      </div>
                      <div className="status-rev">
                        Doanh thu dự kiến: {formatNumber(stats.processingRevenue)} đ
                      </div>
                    </div>
                  </div>

                  <div className="status-item">
                    <div className="status-label">
                      <span className="status-dot dot-delivering" />
                      <span className="status-name">Đang giao hàng (Delivering)</span>
                    </div>
                    <div className="status-value">
                      <div className="status-count">
                        {stats.deliveringCount} đơn hàng
                        <span
                          style={{ fontSize: '0.95rem', color: 'var(--color-warning)', marginLeft: '5px' }}
                        >
                          ({pct(stats.deliveringCount)}%)
                        </span>
                      </div>
                      <div className="status-rev">
                        Đang vận chuyển: {formatNumber(stats.deliveringRevenue)} đ
                      </div>
                    </div>
                  </div>

                  <div className="status-item">
                    <div className="status-label">
                      <span className="status-dot dot-delivered" />
                      <span className="status-name">Đã giao hàng (Delivered)</span>
                    </div>
                    <div className="status-value">
                      <div className="status-count" style={{ color: 'var(--color-success)' }}>
                        {stats.deliveredCount} đơn hàng
                        <span
                          style={{ fontSize: '0.95rem', color: 'var(--color-success)', marginLeft: '5px' }}
                        >
                          ({pct(stats.deliveredCount)}%)
                        </span>
                      </div>
                      <div className="status-rev">
                        Doanh thu thực tế: {formatNumber(stats.deliveredRevenue)} đ
                      </div>
                    </div>
                  </div>

                  <div className="status-item">
                    <div className="status-label">
                      <span className="status-dot dot-cancelled" />
                      <span className="status-name">Đã hủy (Cancelled)</span>
                    </div>
                    <div className="status-value">
                      <div className="status-count" style={{ color: 'var(--color-danger)' }}>
                        {stats.cancelledCount} đơn hàng
                        <span
                          style={{ fontSize: '0.95rem', color: 'var(--color-danger)', marginLeft: '5px' }}
                        >
                          ({pct(stats.cancelledCount)}%)
                        </span>
                      </div>
                      <div className="status-rev">
                        Giá trị hủy bỏ: {formatNumber(stats.cancelledRevenue)} đ
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="panel"
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}
              >
                <h3 style={{ alignSelf: 'flex-start', width: '100%' }}>Tỷ lệ trạng thái đơn</h3>
                <div className="chart-container" style={{ height: 'auto', minHeight: '300px' }}>
                  <StatusDoughnutChart stats={stats} />
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
