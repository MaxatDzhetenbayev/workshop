export interface User {
  id: string;
  email: string;
  name: string | null;
}

export interface Message {
  id: string;
  content: string;
  userId: string;
  chatId: string;
  createdAt: string;
  updatedAt: string;
  user: User;
}

export interface ChatParticipant {
  id: string;
  userId: string;
  chatId: string;
  joinedAt: string;
  user: User;
}

export interface Chat {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  participants: ChatParticipant[];
  messages?: Message[];
}


