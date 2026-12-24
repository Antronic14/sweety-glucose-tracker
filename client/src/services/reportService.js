import api from './api.js';

export const reportService = {
  async getDaily(date) {
    const { data } = await api.get('/reports/daily', { params: { date } });
    return data.data;
  },

  async getMonthToDate(date) {
    const { data } = await api.get('/reports/month-to-date', { params: { date } });
    return data.data;
  },

  async getMonthly(date) {
    const { data } = await api.get('/reports/monthly', { params: { date } });
    return data.data;
  },

  async getTrends(date, range = 'month-to-date') {
    const { data } = await api.get('/reports/trends', { params: { date, range } });
    return data.data;
  },
};
