import { useEffect, useRef } from 'react';
import { useSocket } from '../context/SocketContext';

export function useSocketRoom(roomId, { onMessage, onOfferAccepted, onError } = {}) {
  const { socket, connected } = useSocket();
  const callbacksRef = useRef({ onMessage, onOfferAccepted, onError });

  useEffect(() => {
    callbacksRef.current = { onMessage, onOfferAccepted, onError };
  }, [onMessage, onOfferAccepted, onError]);

  useEffect(() => {
    if (!socket || !roomId || !connected) return;

    socket.emit('join_room', { roomId });

    const handleReceiveMessage = (message) => {
      callbacksRef.current.onMessage?.(message);
    };

    const handleOfferAccepted = (payload) => {
      callbacksRef.current.onOfferAccepted?.(payload);
    };

    const handleSocketError = (payload) => {
      callbacksRef.current.onError?.(payload?.message || 'Chat action failed.');
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('offer_accepted', handleOfferAccepted);
    socket.on('socket_error', handleSocketError);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('offer_accepted', handleOfferAccepted);
      socket.off('socket_error', handleSocketError);
      socket.emit('leave_room', { roomId });
    };
  }, [socket, roomId, connected]);

  return { socket, connected };
}
