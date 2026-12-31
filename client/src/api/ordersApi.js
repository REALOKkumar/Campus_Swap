import { api } from './client';

export const ordersApi = {
  create: (payload) => api.post('/orders/create', payload).then((r) => r.data),
  verifyPayment: (payload) => api.post('/orders/verify-payment', payload).then((r) => r.data),
  verifyOtp: (payload) => api.post('/orders/verify-otp', payload).then((r) => r.data),
  getMyOrders: () => api.get('/orders/my-orders').then((r) => r.data),
};
