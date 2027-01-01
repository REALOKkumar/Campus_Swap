import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { io } from 'socket.io-client';
import { getAuthToken } from '../api/client';
import { useAuth } from '../hooks/useAuth';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL?.replace(/\/+$/, '') || 'http://localhost:5000';

export const SocketContext = createContext({
  socket: null,
  connected: false,
  connectionError: '',
});

export function SocketProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [connectionError, setConnectionError] = useState('');

  useEffect(() => {
    if (!isAuthenticated || !user?.id) {
      setConnected(false);
      setConnectionError('');
      setSocket((prev) => {
        if (prev) prev.disconnect();
        return null;
      });
      return;
    }

    const token = getAuthToken();
    const instance = io(SOCKET_URL, {
      withCredentials: true,
      auth: token ? { token } : undefined,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 8,
      reconnectionDelay: 1200,
    });

    instance.on('connect', () => {
      setConnected(true);
      setConnectionError('');
    });

    instance.on('disconnect', () => {
      setConnected(false);
    });

    instance.on('connect_error', (err) => {
      setConnected(false);
      setConnectionError(err?.message || 'Real-time chat disconnected.');
    });

    setSocket(instance);

    return () => {
      instance.removeAllListeners();
      instance.disconnect();
      setConnected(false);
      setSocket(null);
    };
  }, [isAuthenticated, user?.id]);

  const value = useMemo(
    () => ({ socket, connected, connectionError }),
    [socket, connected, connectionError]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}

export function useSocket() {
  return useContext(SocketContext);
}
