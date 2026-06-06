import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import type { Socket } from 'socket.io-client';
import { createChatSocket } from '@/api/chat-socket';
import { apiJson } from '@/api/http';
import { UK } from '@/locale/uk';
import type { ChatMessageDto, ChatMessagesPage, ChatRoomDto } from '@/types/chat';
import { ApiError } from '@/types/api-error';
import { useAuthStore } from '@/stores/auth-store';

const PAGE = 50;

export function ChatRoomPage() {
  const { eventId, bookingId } = useParams<{ eventId?: string; bookingId?: string }>();
  const scope = eventId ? ('event' as const) : ('booking' as const);
  const subjectId = eventId ?? bookingId ?? '';
  const accessToken = useAuthStore((s) => s.accessToken);
  const myId = useAuthStore((s) => s.user?.id);
  const queryClient = useQueryClient();

  const [older, setOlder] = useState<ChatMessageDto[]>([]);
  const [olderCursor, setOlderCursor] = useState<string | null>(null);
  const [typingPeer, setTypingPeer] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [socketError, setSocketError] = useState<string | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const typingClearRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emitTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cursorHydratedRef = useRef(false);

  const roomQuery = useQuery({
    queryKey: ['chat-room', scope, subjectId],
    queryFn: () =>
      scope === 'event'
        ? apiJson<ChatRoomDto>(`/chat/events/${subjectId}/room`)
        : apiJson<ChatRoomDto>(`/chat/bookings/${subjectId}/room`),
    enabled: Boolean(subjectId && accessToken),
  });

  const roomId = roomQuery.data?.roomId;

  const messagesQuery = useQuery({
    queryKey: ['chat-messages', scope, subjectId],
    queryFn: () =>
      scope === 'event'
        ? apiJson<ChatMessagesPage>(`/chat/events/${subjectId}/messages?limit=${PAGE}`)
        : apiJson<ChatMessagesPage>(`/chat/bookings/${subjectId}/messages?limit=${PAGE}`),
    enabled: Boolean(subjectId && roomId),
  });

  useEffect(() => {
    if (!messagesQuery.isSuccess || !messagesQuery.data || cursorHydratedRef.current) return;
    cursorHydratedRef.current = true;
    setOlderCursor(messagesQuery.data.hasMore ? messagesQuery.data.nextBeforeId : null);
  }, [messagesQuery.isSuccess, messagesQuery.data]);

  const mergeMessages = (): ChatMessageDto[] => {
    const base = messagesQuery.data?.items ?? [];
    return [...older, ...base];
  };

  const appendIncoming = useCallback(
    (msg: ChatMessageDto) => {
      queryClient.setQueryData(
        ['chat-messages', scope, subjectId],
        (prev: ChatMessagesPage | undefined) => {
          if (!prev) return prev;
          if (prev.items.some((m) => m.id === msg.id)) return prev;
          return { ...prev, items: [...prev.items, msg] };
        },
      );
    },
    [queryClient, scope, subjectId],
  );

  useEffect(() => {
    if (!roomId || !accessToken) return;

    const socket = createChatSocket(accessToken);
    socketRef.current = socket;

    const onConnect = () => {
      setSocketError(null);
      setSocketConnected(true);
      socket.emit('joinRoom', { roomId });
    };

    const onMsg = (msg: ChatMessageDto) => {
      if (msg.roomId !== roomId) return;
      appendIncoming(msg);
    };

    const onTyping = (p: { userId: string; firstName: string; typing: boolean }) => {
      if (!myId || p.userId === myId) return;
      if (typingClearRef.current) {
        clearTimeout(typingClearRef.current);
        typingClearRef.current = null;
      }
      if (p.typing) {
        setTypingPeer(p.firstName);
        typingClearRef.current = setTimeout(() => setTypingPeer(null), 2500);
      } else {
        setTypingPeer(null);
      }
    };

    socket.on('connect', onConnect);
    socket.on('message', onMsg);
    socket.on('typing', onTyping);
    const onDisconnect = () => {
      setSocketConnected(false);
      setSocketError(UK.chat.socketDisconnected);
    };
    const onConnectError = () => {
      setSocketConnected(false);
      setSocketError(UK.chat.socketConnectError);
    };
    socket.on('disconnect', onDisconnect);
    socket.on('connect_error', onConnectError);

    if (socket.connected) onConnect();

    return () => {
      socket.emit('leaveRoom', { roomId });
      socket.off('connect', onConnect);
      socket.off('message', onMsg);
      socket.off('typing', onTyping);
      socket.off('disconnect', onDisconnect);
      socket.off('connect_error', onConnectError);
      socket.disconnect();
      socketRef.current = null;
      setSocketConnected(false);
      if (typingClearRef.current) clearTimeout(typingClearRef.current);
    };
  }, [roomId, accessToken, myId, scope, subjectId, appendIncoming]);

  const loadOlder = useMutation({
    mutationFn: async () => {
      if (!olderCursor || !subjectId) return null;
      const q = `limit=${PAGE}&before=${encodeURIComponent(olderCursor)}`;
      return scope === 'event'
        ? apiJson<ChatMessagesPage>(`/chat/events/${subjectId}/messages?${q}`)
        : apiJson<ChatMessagesPage>(`/chat/bookings/${subjectId}/messages?${q}`);
    },
    onSuccess: (page) => {
      if (!page) return;
      setOlder((o) => [...page.items, ...o]);
      setOlderCursor(page.hasMore ? page.nextBeforeId : null);
    },
  });

  const send = () => {
    const body = draft.trim();
    if (!body || !roomId || !socketRef.current?.connected) return;
    socketRef.current.emit('sendMessage', { roomId, body });
    setDraft('');
    socketRef.current.emit('typing', { roomId, typing: false });
  };

  const onDraftChange = (v: string) => {
    setDraft(v);
    const sock = socketRef.current;
    if (!sock?.connected || !roomId) return;
    sock.emit('typing', { roomId, typing: true });
    if (emitTypingTimerRef.current) clearTimeout(emitTypingTimerRef.current);
    emitTypingTimerRef.current = setTimeout(() => {
      sock.emit('typing', { roomId, typing: false });
    }, 2000);
  };

  const eventTitleQ = useQuery({
    queryKey: ['event', subjectId],
    queryFn: () => apiJson<{ title: string }>(`/events/${subjectId}`),
    enabled: scope === 'event' && Boolean(subjectId),
  });

  const bookingTitleQ = useQuery({
    queryKey: ['booking', subjectId],
    queryFn: () => apiJson<{ service: { title: string } }>(`/bookings/${subjectId}`),
    enabled: scope === 'booking' && Boolean(subjectId),
  });

  if (!subjectId) {
    return (
      <section className="page">
        <p className="error">{UK.chat.missingSubject}</p>
      </section>
    );
  }

  const back =
    scope === 'event' ? (
      <Link to={`/events/${subjectId}`}>← {UK.eventDetail.title}</Link>
    ) : (
      <Link to={`/bookings/${subjectId}`}>← {UK.chat.backToBooking}</Link>
    );

  const title =
    scope === 'event'
      ? (eventTitleQ.data?.title ?? UK.chat.eventChat)
      : (bookingTitleQ.data?.service.title ?? UK.chat.bookingChat);

  const loadErr =
    roomQuery.error instanceof ApiError
      ? roomQuery.error.body.message
      : roomQuery.isError
        ? UK.chat.loadError
        : null;

  const messages = mergeMessages();

  return (
    <section className="page chat-page" key={`${scope}-${subjectId}`}>
      <p className="breadcrumb">{back}</p>
      <div className="page-toolbar">
        <h1>{title}</h1>
        <span className="muted small">{scope === 'event' ? UK.chat.eventChat : UK.chat.bookingChat}</span>
      </div>

      {loadErr && <p className="callout-error">{loadErr}</p>}
      {socketError && <p className="callout-error">{socketError}</p>}

      {roomQuery.isLoading && <p className="muted">{UK.common.loading}</p>}

      {olderCursor && (
        <div className="chat-load-older">
          <button
            type="button"
            className="btn-secondary"
            disabled={loadOlder.isPending}
            onClick={() => loadOlder.mutate()}
          >
            {loadOlder.isPending ? UK.common.loading : UK.chat.loadOlder}
          </button>
        </div>
      )}

      <div className="chat-shell">
        <ul className="chat-messages" aria-live="polite">
          {messagesQuery.isLoading && <li className="muted">{UK.common.loading}</li>}
          {!messagesQuery.isLoading && messages.length === 0 && (
            <li className="muted">{UK.chat.empty}</li>
          )}
          {messages.map((m) => (
            <li
              key={m.id}
              className={`chat-row ${m.sender.id === myId ? 'chat-row--own' : ''}`}
            >
              <div className="chat-row__bubble">
                <span className="chat-row__author">
                  {m.sender.firstName} {m.sender.lastName}
                </span>
                <p className="chat-row__body">{m.body}</p>
                <span className="chat-row__meta">{new Date(m.createdAt).toLocaleString()}</span>
              </div>
            </li>
          ))}
        </ul>

        {typingPeer && <p className="chat-typing">{UK.chat.typing(typingPeer)}</p>}

        <div className="chat-compose">
          <label className="field chat-compose__field">
            <span className="sr-only">{UK.chat.messageLabel}</span>
            <textarea
              rows={2}
              value={draft}
              placeholder={UK.chat.placeholder}
              onChange={(e) => onDraftChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send();
                }
              }}
            />
          </label>
          <button
            type="button"
            className="btn-primary"
            disabled={!draft.trim() || !socketConnected}
            onClick={() => send()}
          >
            {UK.chat.send}
          </button>
        </div>
      </div>
    </section>
  );
}
