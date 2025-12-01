import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001';

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      const newSocket = io(SOCKET_URL, {
        auth: {
          token: localStorage.getItem('access_token'),
          userId: user.id
        },
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5,
        reconnectionDelay: 1000
      });

      newSocket.on('connect', () => {
        console.log('Socket connected');
        setIsConnected(true);
        newSocket.emit('user:online', { userId: user.id });
      });

      newSocket.on('disconnect', () => {
        console.log('Socket disconnected');
        setIsConnected(false);
      });

      newSocket.on('connect_error', (error) => {
        console.log('Socket connection error:', error.message);
        setIsConnected(false);
      });

      // Notification handlers
      newSocket.on('notification:new', (notification) => {
        setNotifications(prev => [notification, ...prev]);
        setUnreadCount(prev => prev + 1);
      });

      newSocket.on('notification:count', (count) => {
        setUnreadCount(count);
      });

      setSocket(newSocket);

      return () => {
        newSocket.emit('user:offline', { userId: user.id });
        newSocket.disconnect();
      };
    } else {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
    }
  }, [isAuthenticated, user]);

  // Join event room for real-time chat
  const joinEventRoom = useCallback((eventId) => {
    if (socket && isConnected) {
      socket.emit('join_event', eventId);
    }
  }, [socket, isConnected]);

  // Leave event room
  const leaveEventRoom = useCallback((eventId) => {
    if (socket && isConnected) {
      socket.emit('leave_event', eventId);
    }
  }, [socket, isConnected]);

  // Send chat message
  const sendChatMessage = useCallback((eventId, message) => {
    if (socket && isConnected) {
      socket.emit('chat_message', {
        eventId,
        message
      });
    }
  }, [socket, isConnected]);

  // Send typing indicator
  const sendTyping = useCallback((eventId, isTyping) => {
    if (socket && isConnected) {
      if (isTyping) {
        socket.emit('typing_start', eventId);
      } else {
        socket.emit('typing_stop', eventId);
      }
    }
  }, [socket, isConnected]);

  // Mark notification as read
  const markNotificationRead = useCallback((notificationId) => {
    if (socket && isConnected) {
      socket.emit('notification:read', { notificationId, userId: user?.id });
      setNotifications(prev => 
        prev.map(n => n.id === notificationId ? { ...n, is_read: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    }
  }, [socket, isConnected, user]);

  // Subscribe to specific events
  const subscribe = useCallback((event, callback) => {
    if (socket) {
      socket.on(event, callback);
      return () => socket.off(event, callback);
    }
    return () => {};
  }, [socket]);

  const value = {
    socket,
    isConnected,
    notifications,
    unreadCount,
    setNotifications,
    setUnreadCount,
    joinEventRoom,
    leaveEventRoom,
    sendChatMessage,
    sendTyping,
    markNotificationRead,
    subscribe
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};

