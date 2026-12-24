import api from './api.js';

export const readingService = {
  async list(params = {}) {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, val]) => val !== undefined && val !== null && val !== '')
    );
    const { data } = await api.get('/readings', { params: cleanParams });
    return {
      readings: data.data,
      pagination: data.pagination,
    };
  },

  async getById(id) {
    const { data } = await api.get(`/readings/${id}`);
    return data.data;
  },

  async create(payload) {
    const { data } = await api.post('/readings', payload);
    return data.data;
  },

  async update(id, payload) {
    const { data } = await api.patch(`/readings/${id}`, payload);
    return data.data;
  },

  async remove(id) {
    const { data } = await api.delete(`/readings/${id}`);
    return data;
  },
};
