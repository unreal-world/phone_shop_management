const asyncHandler = require('../utils/asyncHandler');
const statisticsService = require('../services/statistics.service');
const ExcelStatisticsReport = require('../template/report/ExcelStatisticsReport');
const PdfStatisticsReport = require('../template/report/PdfStatisticsReport');

const getStatistics = asyncHandler(async (req, res) => {
  const data = await statisticsService.getStatistics();
  res.json({
    success: true,
    message: 'Lấy dữ liệu thống kê thành công.',
    data,
  });
});

const exportExcel = asyncHandler(async (req, res) => {
  const report = new ExcelStatisticsReport(statisticsService);
  const filename = `Bao_Cao_Thong_Ke_Cua_Hang_${Date.now()}.csv`;
  await report.exportReport(res, filename);
});

const exportPdf = asyncHandler(async (req, res) => {
  const report = new PdfStatisticsReport(statisticsService);
  const filename = `Bao_Cao_Thong_Ke_Cua_Hang_${Date.now()}.html`;
  await report.exportReport(res, filename);
});

module.exports = {
  getStatistics,
  exportExcel,
  exportPdf,
};
