import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Header from '../../components/Header';
import Alert from '../../components/Alert';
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
    { label: 'Chờ xử lý', count: stats.processingCount, color: '#2563EB' },
    { label: 'Đang giao', count: stats.deliveringCount, color: '#F59E0B' },
    { label: 'Đã giao', count: stats.deliveredCount, color: '#10B981' },
    { label: 'Đã hủy', count: stats.cancelledCount, color: '#EF4444' },
  ];

  const total = segments.reduce((sum, s) => sum + s.count, 0);
  const radius = 78;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <div className="chart-panel-body">
      <svg viewBox="0 0 220 220" width="220" height="220" role="img" aria-label="Biểu đồ trạng thái đơn">
        {total === 0 ? (
          <circle
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth="28"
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
                strokeWidth="28"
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
          fill="#0F172A"
          fontSize="28"
          fontWeight="800"
        >
          {total}
        </text>
        <text x="110" y="128" textAnchor="middle" fill="#64748B" fontSize="12" fontWeight="600">
          {total === 0 ? 'Chưa có đơn' : 'Tổng đơn hàng'}
        </text>
      </svg>

      <div className="chart-legend">
        {segments.map((seg) => {
          const pct = total > 0 ? ((seg.count / total) * 100).toFixed(1) : '0.0';
          return (
            <div key={seg.label} className="chart-legend-item">
              <div className="chart-legend-left">
                <span className="chart-legend-swatch" style={{ backgroundColor: seg.color }} />
                <span>{seg.label}</span>
              </div>
              <span className="chart-legend-pct">{pct}%</span>
            </div>
          );
        })}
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

  const statusRows = [
    {
      key: 'processing',
      name: 'Chờ xử lý (Processing)',
      dotClass: 'dot-processing',
      color: '#2563EB',
      count: stats.processingCount,
      revenueLabel: 'Doanh thu dự kiến',
      revenue: stats.processingRevenue,
    },
    {
      key: 'delivering',
      name: 'Đang giao hàng (Delivering)',
      dotClass: 'dot-delivering',
      color: '#F59E0B',
      count: stats.deliveringCount,
      revenueLabel: 'Đang vận chuyển',
      revenue: stats.deliveringRevenue,
    },
    {
      key: 'delivered',
      name: 'Đã giao hàng (Delivered)',
      dotClass: 'dot-delivered',
      color: '#10B981',
      count: stats.deliveredCount,
      revenueLabel: 'Doanh thu thực tế',
      revenue: stats.deliveredRevenue,
    },
    {
      key: 'cancelled',
      name: 'Đã hủy (Cancelled)',
      dotClass: 'dot-cancelled',
      color: '#EF4444',
      count: stats.cancelledCount,
      revenueLabel: 'Giá trị hủy bỏ',
      revenue: stats.cancelledRevenue,
    },
  ];

  return (
    <div className="app-shell">
      <Header />

      <main className="page-container">
        <div className="page-header">
          <div>
            <h1 className="page-title">Bảng thống kê hoạt động</h1>
            <p className="page-subtitle">
              Tổng quan doanh thu, đơn hàng và tình trạng kho hàng PhoneStore
            </p>
          </div>

          <div className="stats-actions">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exporting === 'excel'}
              className="btn btn-export-excel"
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
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              <span>{exporting === 'excel' ? 'Đang xuất...' : 'Xuất Excel'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportPdf}
              disabled={exporting === 'pdf'}
              className="btn btn-export-pdf"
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
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              <span>{exporting === 'pdf' ? 'Đang xuất...' : 'Xuất PDF'}</span>
            </button>

            <Link to="/" className="back-link">
              ← Trang chủ
            </Link>
          </div>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />

        {loading ? (
          <div className="loading-state">
            <div className="spinner" />
            <span>Đang tải dữ liệu thống kê...</span>
          </div>
        ) : (
          <>
            <section className="metrics-grid" aria-label="Chỉ số tổng quan">
              <div className="metric-card">
                <div className="metric-card-top">
                  <span className="metric-title">Tổng Doanh Thu</span>
                  <span className="metric-icon metric-icon--blue" aria-hidden="true">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    >
                      <line x1="12" y1="1" x2="12" y2="23" />
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                    </svg>
                  </span>
                </div>
                <div className="metric-value">
                  {formatNumber(stats.totalRevenue)}
                  <span className="metric-unit">VNĐ</span>
                </div>
                <div className="metric-subtitle">Không bao gồm đơn hàng bị hủy</div>
              </div>

              <div className="metric-card">
                <div className="metric-card-top">
                  <span className="metric-title">Tổng Đơn Hàng</span>
                  <span className="metric-icon metric-icon--green" aria-hidden="true">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    >
                      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                      <line x1="3" y1="6" x2="21" y2="6" />
                      <path d="M16 10a4 4 0 0 1-8 0" />
                    </svg>
                  </span>
                </div>
                <div className="metric-value">{stats.totalOrders}</div>
                <div className="metric-subtitle">Đơn đặt hàng trên hệ thống</div>
              </div>

              <div className="metric-card">
                <div className="metric-card-top">
                  <span className="metric-title">Mẫu Sản Phẩm</span>
                  <span className="metric-icon metric-icon--amber" aria-hidden="true">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    >
                      <rect x="6" y="2" width="12" height="20" rx="2.5" />
                      <line x1="12" y1="18" x2="12.01" y2="18" />
                    </svg>
                  </span>
                </div>
                <div className="metric-value">{stats.totalProductTypes}</div>
                <div className="metric-subtitle">Các mẫu điện thoại trong danh mục</div>
              </div>

              <div className="metric-card">
                <div className="metric-card-top">
                  <span className="metric-title">Số Lượng Trong Kho</span>
                  <span className="metric-icon metric-icon--sky" aria-hidden="true">
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                    >
                      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                      <line x1="12" y1="22.08" x2="12" y2="12" />
                    </svg>
                  </span>
                </div>
                <div className="metric-value">{formatNumber(stats.totalProductsStock)}</div>
                <div className="metric-subtitle">Tổng số sản phẩm còn lại</div>
              </div>
            </section>

            <section className="dashboard-details">
              <div className="stats-panel">
                <h3 className="stats-panel-title">Chi tiết theo trạng thái đơn hàng</h3>
                <div className="status-list">
                  {statusRows.map((row) => {
                    const rowPct = pct(row.count);
                    return (
                      <div key={row.key} className="status-item">
                        <div className="status-item-top">
                          <div className="status-label">
                            <span className={`status-dot ${row.dotClass}`} />
                            <span className="status-name">{row.name}</span>
                          </div>
                          <div className="status-value">
                            <div className="status-count">
                              {row.count} đơn hàng
                              <span className="status-pct" style={{ color: row.color }}>
                                ({rowPct}%)
                              </span>
                            </div>
                            <div className="status-rev">
                              {row.revenueLabel}: {formatNumber(row.revenue)} đ
                            </div>
                          </div>
                        </div>
                        <div className="status-progress-track">
                          <div
                            className="status-progress-fill"
                            style={{ width: `${rowPct}%`, backgroundColor: row.color }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="stats-panel">
                <h3 className="stats-panel-title">Tỷ lệ trạng thái đơn</h3>
                <StatusDoughnutChart stats={stats} />
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
