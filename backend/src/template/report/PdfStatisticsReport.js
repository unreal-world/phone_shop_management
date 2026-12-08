const StatisticsReportTemplate = require('./StatisticsReportTemplate');

const formatCurrency = (val) => Math.round(Number(val) || 0).toLocaleString('en-US');

const formatDateTime = (date) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

const formatPercent = (part, total) => {
  if (!total || total <= 0) return '0.0';
  return ((part * 100) / total).toFixed(1);
};

class PdfStatisticsReport extends StatisticsReportTemplate {
  formatData(data) {
    const formattedDate = formatDateTime(new Date());

    const totalRevenueStr = formatCurrency(data.totalRevenue);
    const processingRevenueStr = formatCurrency(data.processingRevenue);
    const deliveringRevenueStr = formatCurrency(data.deliveringRevenue);
    const deliveredRevenueStr = formatCurrency(data.deliveredRevenue);
    const cancelledRevenueStr = formatCurrency(data.cancelledRevenue);

    return `<!DOCTYPE html>
<html lang="vi">
<head>
    <meta charset="UTF-8">
    <title>Báo cáo thống kê hoạt động - Phone Store</title>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --primary: #2563eb;
            --success: #10b981;
            --warning: #f59e0b;
            --danger: #ef4444;
            --info: #06b6d4;
            --text-main: #1e293b;
            --text-muted: #64748b;
            --bg-light: #f8fafc;
            --border: #e2e8f0;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body {
            font-family: 'Outfit', sans-serif;
            color: var(--text-main);
            background-color: #ffffff;
            line-height: 1.5;
            padding: 40px;
        }
        .container {
            max-width: 850px;
            margin: 0 auto;
        }
        .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 3px solid var(--primary);
            padding-bottom: 20px;
            margin-bottom: 30px;
        }
        .brand h1 {
            color: var(--primary);
            font-size: 28px;
            font-weight: 700;
            text-transform: uppercase;
        }
        .brand p {
            font-size: 14px;
            color: var(--text-muted);
        }
        .meta-info {
            text-align: right;
            font-size: 13px;
            color: var(--text-muted);
        }
        .report-title {
            text-align: center;
            font-size: 22px;
            font-weight: 600;
            margin-bottom: 30px;
            color: #0f172a;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 15px;
            margin-bottom: 35px;
        }
        .card {
            background: var(--bg-light);
            border: 1px solid var(--border);
            border-radius: 8px;
            padding: 15px;
            text-align: center;
        }
        .card-title {
            font-size: 12px;
            font-weight: 500;
            color: var(--text-muted);
            text-transform: uppercase;
            margin-bottom: 8px;
        }
        .card-value {
            font-size: 18px;
            font-weight: 700;
            color: #0f172a;
        }
        .card-value span {
            font-size: 12px;
            font-weight: 500;
            color: var(--text-muted);
        }
        table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 40px;
        }
        th, td {
            padding: 12px 15px;
            text-align: left;
            border-bottom: 1px solid var(--border);
        }
        th {
            background-color: var(--bg-light);
            color: #0f172a;
            font-weight: 600;
            font-size: 13px;
            text-transform: uppercase;
        }
        td {
            font-size: 14px;
        }
        .badge {
            display: inline-block;
            padding: 4px 8px;
            border-radius: 4px;
            font-size: 11px;
            font-weight: 600;
            color: #fff;
            text-transform: uppercase;
        }
        .badge-processing { background-color: var(--info); }
        .badge-delivering { background-color: var(--warning); }
        .badge-delivered { background-color: var(--success); }
        .badge-cancelled { background-color: var(--danger); }
        .text-right { text-align: right; }
        .signatures {
            display: flex;
            justify-content: space-between;
            margin-top: 60px;
            font-size: 14px;
        }
        .signature-box {
            text-align: center;
            width: 250px;
        }
        .signature-box p {
            margin-bottom: 80px;
        }
        .signature-box .name {
            font-weight: 600;
            text-decoration: underline;
        }
        @media print {
            body { padding: 0; }
            .no-print { display: none; }
            .card {
                border: 1px solid #cbd5e1 !important;
                background: #f8fafc !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            th {
                background-color: #f1f5f9 !important;
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .badge {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
            }
            .badge-processing { background-color: #0284c7 !important; }
            .badge-delivering { background-color: #d97706 !important; }
            .badge-delivered { background-color: #059669 !important; }
            .badge-cancelled { background-color: #dc2626 !important; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="brand">
                <h1>PHONE STORE</h1>
                <p>Hệ thống quản lý cửa hàng điện thoại di động</p>
            </div>
            <div class="meta-info">
                <p>Mẫu số: B01-STT</p>
                <p>Thời gian xuất: ${formattedDate}</p>
                <p>Người xuất: Người quản trị</p>
            </div>
        </div>

        <div class="report-title">
            Báo cáo thống kê hoạt động kinh doanh
        </div>

        <div class="grid">
            <div class="card">
                <div class="card-title">Tổng doanh thu</div>
                <div class="card-value" style="color: var(--primary);">${totalRevenueStr} <span>đ</span></div>
            </div>
            <div class="card">
                <div class="card-title">Tổng đơn hàng</div>
                <div class="card-value">${data.totalOrders} <span>đơn</span></div>
            </div>
            <div class="card">
                <div class="card-title">Mẫu sản phẩm</div>
                <div class="card-value">${data.totalProductTypes} <span>mẫu</span></div>
            </div>
            <div class="card">
                <div class="card-title">Hàng trong kho</div>
                <div class="card-value">${data.totalProductsStock} <span>cái</span></div>
            </div>
        </div>

        <table>
            <thead>
                <tr>
                    <th>Trạng thái đơn hàng</th>
                    <th class="text-right">Số lượng đơn</th>
                    <th class="text-right">Tỷ lệ (%)</th>
                    <th class="text-right">Doanh thu / Giá trị tương ứng</th>
                </tr>
            </thead>
            <tbody>
                <tr>
                    <td><span class="badge badge-processing">Chờ xử lý</span></td>
                    <td class="text-right">${data.processingCount}</td>
                    <td class="text-right">${formatPercent(data.processingCount, data.totalOrders)}%</td>
                    <td class="text-right">${processingRevenueStr} VNĐ</td>
                </tr>
                <tr>
                    <td><span class="badge badge-delivering">Đang giao hàng</span></td>
                    <td class="text-right">${data.deliveringCount}</td>
                    <td class="text-right">${formatPercent(data.deliveringCount, data.totalOrders)}%</td>
                    <td class="text-right">${deliveringRevenueStr} VNĐ</td>
                </tr>
                <tr>
                    <td><span class="badge badge-delivered">Đã giao hàng</span></td>
                    <td class="text-right" style="font-weight: 500; color: var(--success);">${data.deliveredCount}</td>
                    <td class="text-right">${formatPercent(data.deliveredCount, data.totalOrders)}%</td>
                    <td class="text-right" style="font-weight: 500; color: var(--success);">${deliveredRevenueStr} VNĐ</td>
                </tr>
                <tr>
                    <td><span class="badge badge-cancelled">Đã hủy</span></td>
                    <td class="text-right" style="color: var(--danger);">${data.cancelledCount}</td>
                    <td class="text-right">${formatPercent(data.cancelledCount, data.totalOrders)}%</td>
                    <td class="text-right" style="color: var(--danger);">${cancelledRevenueStr} VNĐ</td>
                </tr>
            </tbody>
        </table>

        <div class="signatures">
            <div class="signature-box">
                <p>Người lập báo cáo</p>
                <p class="name">Quản lý Cửa hàng</p>
            </div>
            <div class="signature-box">
                <p>Giám đốc duyệt</p>
                <p class="name">Ban Giám Đốc</p>
            </div>
        </div>
    </div>

    <script type="text/javascript">
        window.onload = function() {
            setTimeout(function() {
                window.print();
            }, 500);
        }
    </script>
</body>
</html>`;
  }

  createFile(formattedContent) {
    return Buffer.from(formattedContent, 'utf8');
  }

  getContentType() {
    return 'text/html; charset=UTF-8';
  }
}

module.exports = PdfStatisticsReport;
