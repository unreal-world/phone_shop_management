const StatisticsReportTemplate = require('./StatisticsReportTemplate');

class ExcelStatisticsReport extends StatisticsReportTemplate {
  formatData(data) {
    const lines = [];

    // CSV Headers
    lines.push('Chỉ số thống kê,Giá trị,Đơn vị / Mô tả');

    // Tổng quan
    lines.push(`Tổng Doanh Thu,${Math.round(data.totalRevenue)},VNĐ (Không bao gồm đơn hàng bị hủy)`);
    lines.push(`Tổng Đơn Hàng,${data.totalOrders},Đơn đặt hàng trên hệ thống`);
    lines.push(`Mẫu Sản Phẩm,${data.totalProductTypes},Các mẫu điện thoại trong danh mục`);
    lines.push(`Số Lượng Trong Kho,${data.totalProductsStock},Tổng số sản phẩm còn lại`);

    lines.push('');

    // Phân loại trạng thái
    lines.push('Trạng thái đơn hàng,Số lượng đơn hàng,Doanh thu tương ứng (VNĐ)');
    lines.push(`Chờ xử lý (Processing),${data.processingCount},${Math.round(data.processingRevenue)}`);
    lines.push(`Đang giao hàng (Delivering),${data.deliveringCount},${Math.round(data.deliveringRevenue)}`);
    lines.push(`Đã giao hàng (Delivered),${data.deliveredCount},${Math.round(data.deliveredRevenue)}`);
    lines.push(`Đã hủy (Cancelled),${data.cancelledCount},${Math.round(data.cancelledRevenue)}`);

    return `${lines.join('\n')}\n`;
  }

  createFile(formattedContent) {
    const bom = Buffer.from([0xef, 0xbb, 0xbf]); // UTF-8 BOM cho Excel hiển thị tiếng Việt
    const csvBuffer = Buffer.from(formattedContent, 'utf8');
    return Buffer.concat([bom, csvBuffer]);
  }

  getContentType() {
    return 'text/csv; charset=UTF-8';
  }
}

module.exports = ExcelStatisticsReport;
