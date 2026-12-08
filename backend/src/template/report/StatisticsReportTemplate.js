class StatisticsReportTemplate {
  constructor(statisticsService) {
    if (new.target === StatisticsReportTemplate) {
      throw new Error('Cannot instantiate abstract class StatisticsReportTemplate directly');
    }
    this.statisticsService = statisticsService;
  }

  /**
   * Template Method:
   * Đọc dữ liệu -> Định dạng dữ liệu -> Tạo file -> Gửi luồng dữ liệu về trình duyệt.
   */
  async exportReport(res, filename) {
    // 1. Đọc dữ liệu
    const data = await this.readData();
    // 2. Định dạng dữ liệu
    const formattedContent = this.formatData(data);
    // 3. Tạo file
    const fileBuffer = this.createFile(formattedContent);
    // 4. Gửi về trình duyệt
    this.sendToBrowser(res, fileBuffer, filename);
  }

  async readData() {
    return this.statisticsService.getStatistics();
  }

  // eslint-disable-next-line no-unused-vars
  formatData(data) {
    throw new Error('Not implemented: formatData()');
  }

  // eslint-disable-next-line no-unused-vars
  createFile(formattedContent) {
    throw new Error('Not implemented: createFile()');
  }

  getContentType() {
    throw new Error('Not implemented: getContentType()');
  }

  sendToBrowser(res, contentBuffer, filename) {
    res.setHeader('Content-Type', this.getContentType());
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', contentBuffer.length);
    res.send(contentBuffer);
  }
}

module.exports = StatisticsReportTemplate;
