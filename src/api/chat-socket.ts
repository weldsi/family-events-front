import { io, type Socket } from 'socket.io-client';
import { API_URL } from '@/config/env';

export function chatSocketOrigin(): string {
  return new URL(API_URL).origin;
}

export function createChatSocket(accessToken: string): Socket {
  return io(`${chatSocketOrigin()}/chat`, {
    auth: { token: accessToken },
    transports: ['websocket', 'polling'],
    autoConnect: true,
  });
}
