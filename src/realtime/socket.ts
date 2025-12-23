import { io, Socket } from 'socket.io-client';
import { getAuthToken, API_ORIGIN } from '../api/client';

let socket: Socket | null = null;

export function connectSocket(): Socket {
  if (socket) return socket;
  const token = getAuthToken();
  socket = io(API_ORIGIN, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    withCredentials: true,
    auth: token ? { token } : undefined,
  });
  return socket;
}

export function getSocket(): Socket | null {
  return socket;
}

export function joinConversation(conversationId: string) {
  const s = connectSocket();
  s.emit('join_conversation', conversationId);
}

export function joinUserRoom(userId: string) {
  const s = connectSocket();
  s.emit('join_user', userId);
}

export function onSocket(event: string, handler: (...args: any[]) => void) {
  const s = connectSocket();
  s.on(event as any, handler as any);
  return () => s.off(event as any, handler as any);
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
