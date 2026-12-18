'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import api from '../lib/api';
import { connectSocket } from '../lib/socket';

const UnreadMessagesContext = createContext({ unreadCount: 0 });

export function useUnreadMessages() {
  return useContext(UnreadMessagesContext);
}

export default function UnreadMessagesProvider({ children }) {
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!window.localStorage.getItem('token')) return undefined;
    let socket;
    let active = true;
    const refreshCount = () => api.get('/messages/unread-count')
      .then(({ data }) => { if (active) setUnreadCount(data.count); })
      .catch(() => {});
    const onRead = () => refreshCount();

    api.get('/users/me').then(({ data }) => {
      if (!active) return;
      const userId = data._id;
      socket = connectSocket();
      socket.on('chat:message', (message) => {
        if (message.recipient?._id === userId) setUnreadCount((count) => count + 1);
      });
      refreshCount();
    }).catch(() => {});

    window.addEventListener('messages:read', onRead);
    return () => {
      active = false;
      window.removeEventListener('messages:read', onRead);
      socket?.disconnect();
    };
  }, []);

  return <UnreadMessagesContext.Provider value={{ unreadCount }}>{children}</UnreadMessagesContext.Provider>;
}
