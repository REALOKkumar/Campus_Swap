import { api } from './client';

export const chatsApi = {
  getOrCreateRoom: (listingId) =>
    api.post('/chats/room', { listingId }).then((r) => r.data),
  getMyRooms: () => api.get('/chats/my-rooms').then((r) => r.data),
  getMessages: (roomId) => api.get(`/chats/${roomId}/messages`).then((r) => r.data),
};
