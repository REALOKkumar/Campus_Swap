import { api } from './client';

export const listingsApi = {
  list: (params = {}) => {
    const cleanParams = {};
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        cleanParams[key] = value;
      }
    });
    return api.get('/listings', { params: cleanParams }).then((r) => r.data);
  },
  getById: (id) => api.get(`/listings/${id}`).then((r) => r.data),
  create: (formData) =>
    api
      .post('/listings', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  remove: (id) => api.delete(`/listings/${id}`).then((r) => r.data),
};
