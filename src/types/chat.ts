export type ChatMessageDto = {
  id: string;
  roomId: string;
  body: string;
  createdAt: string;
  sender: { id: string; firstName: string; lastName: string };
};

export type ChatMessagesPage = {
  items: ChatMessageDto[];
  hasMore: boolean;
  nextBeforeId: string | null;
};

export type ChatRoomDto = {
  roomId: string;
};
