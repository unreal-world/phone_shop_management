import axiosClient from './axiosClient';

const statisticsApi = {
  getStatistics: () => axiosClient.get('/statistics'),
  exportExcel: () => axiosClient.get('/statistics/export/excel', { responseType: 'blob' }),
  exportPdf: () => axiosClient.get('/statistics/export/pdf', { responseType: 'blob' }),
};

export default statisticsApi;
