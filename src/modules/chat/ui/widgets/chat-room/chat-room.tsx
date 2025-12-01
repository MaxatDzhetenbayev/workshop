"use client";

import { useEffect, useMemo, useRef } from "react";

import { useChatMessages, useSendMessage } from "@/modules/chat/hooks";
import type { Chat, ChatParticipant } from "@/modules/chat/types";
import {
  ChatInput,
  ChatMessage,
  ChatUserList,
} from "@/modules/chat/ui/components";
import { CardContent } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";

export interface ChatRoomProps {
  chat: Chat;
  currentUserId: string;
  participants: ChatParticipant[];
  className?: string;
}

export function ChatRoom({
  chat,
  currentUserId,
  participants,
  className,
}: ChatRoomProps) {
  const { messages, isLoading, addMessage } = useChatMessages(chat.id, true);
  const { sendMessage, isLoading: isSending } = useSendMessage(chat.id);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const prevMessagesLengthRef = useRef(0);

  // Мемоизируем список сообщений для оптимизации
  const messagesList = useMemo(() => {
    return messages.map((message) => (
      <ChatMessage
        key={message.id}
        message={message}
        isOwn={message.userId === currentUserId}
      />
    ));
  }, [messages, currentUserId]);

  // Мемоизируем условия отображения для предотвращения дергания
  const showEmptyState = useMemo(
    () => messages.length === 0 && !isLoading,
    [messages.length, isLoading]
  );
  const showLoadingState = useMemo(
    () => isLoading && messages.length === 0,
    [isLoading, messages.length]
  );

  // Скроллим только при добавлении новых сообщений
  useEffect(() => {
    if (messages.length > prevMessagesLengthRef.current) {
      // Небольшая задержка для завершения рендера
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
    prevMessagesLengthRef.current = messages.length;
  }, [messages.length]);

  const handleSend = async (content: string) => {
    const newMessage = await sendMessage(content);
    // Оптимистично добавляем сообщение в список
    if (newMessage) {
      addMessage(newMessage);
    }
  };

  return (
    <div className={cn("flex flex-col h-full", className)}>
      <div className="flex-1 flex overflow-hidden">
        {/* Область сообщений */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <CardContent className="flex-1 overflow-y-auto p-4">
            {showEmptyState && (
              <div className="text-center text-muted-foreground py-8">
                Нет сообщений. Начните общение!
              </div>
            )}
            {messagesList}
            {showLoadingState && (
              <div className="text-center text-muted-foreground py-8">
                Загрузка сообщений...
              </div>
            )}
            <div ref={messagesEndRef} />
          </CardContent>

          {/* Ввод сообщения */}
          <div className="border-t p-4 shrink-0">
            <ChatInput
              onSend={handleSend}
              isLoading={isSending}
              placeholder="Введите сообщение..."
            />
          </div>
        </div>

        {/* Список участников (скрыт на мобильных) */}
        <div className="hidden md:block w-64 border-l p-4 shrink-0 overflow-y-auto">
          <ChatUserList
            participants={participants}
            currentUserId={currentUserId}
          />
        </div>
      </div>
    </div>
  );
}
