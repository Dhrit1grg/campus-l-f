import { useEffect } from 'react';
import { io } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

let activeSocket = null;

export function getSocket() {
  return activeSocket;
}

export function useSocket() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user) return undefined;
    const socket = io('/', { withCredentials: true, transports: ['websocket', 'polling'] });
    activeSocket = socket;

    socket.on('notification:new', payload => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      queryClient.invalidateQueries({ queryKey: ['notifications-unread'] });
      queryClient.invalidateQueries({ queryKey: ['claims'] });
      queryClient.invalidateQueries({ queryKey: ['security-queue'] });
      queryClient.invalidateQueries({ queryKey: ['my-matches'] });
      if (payload?.notification?.title) {
        toast.info(payload.notification.body, { title: payload.notification.title });
      }
    });

    socket.on('claim:message', payload => {
      if (payload?.claimId) {
        queryClient.invalidateQueries({ queryKey: ['claim-messages', payload.claimId] });
      }
    });

    socket.on('claim:updated', payload => {
      if (payload?.claimId) {
        queryClient.invalidateQueries({ queryKey: ['claim', payload.claimId] });
      }
      queryClient.invalidateQueries({ queryKey: ['claims'] });
      queryClient.invalidateQueries({ queryKey: ['security-queue'] });
      queryClient.invalidateQueries({ queryKey: ['my-items'] });
      queryClient.invalidateQueries({ queryKey: ['items'] });
    });

    socket.on('claim:read', payload => {
      if (payload?.claimId) {
        queryClient.invalidateQueries({ queryKey: ['claim-messages', payload.claimId] });
      }
    });

    return () => {
      if (activeSocket === socket) activeSocket = null;
      socket.disconnect();
    };
  }, [user, queryClient, toast]);
}
