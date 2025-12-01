"use client";

import { useEffect, useRef, useState } from "react";

import type { Message } from "@/modules/chat/types";

/**
 * Хук для получения сообщений через long polling
 *
 * @param chatId - ID чата
 * @param enabled - Включен ли polling
 * @returns Объект с сообщениями, загрузкой и ошибкой
 */
export function useChatMessages(chatId: string | null, enabled = true) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastMessageIdRef = useRef<string | null>(null);
  const isInitialLoadRef = useRef(true);

  useEffect(() => {
    if (!chatId || !enabled) {
      return;
    }

    // Сбрасываем флаг начальной загрузки при смене чата
    isInitialLoadRef.current = true;

    // Отменяем предыдущий запрос
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const fetchMessages = async () => {
      // Устанавливаем loading только для начальной загрузки
      if (isInitialLoadRef.current) {
        setIsLoading(true);
      }
      setError(null);

      // Создаем новый AbortController
      const abortController = new AbortController();
      abortControllerRef.current = abortController;

      try {
        const url = new URL(
          `/api/chats/${chatId}/messages`,
          window.location.origin
        );
        if (lastMessageIdRef.current) {
          url.searchParams.set("lastMessageId", lastMessageIdRef.current);
        }

        const response = await fetch(url.toString(), {
          signal: abortController.signal,
        });

        if (!response.ok) {
          throw new Error("Ошибка при получении сообщений");
        }

        const data = await response.json();

        if (data.messages && data.messages.length > 0) {
          setMessages((prev) => {
            // Объединяем новые сообщения с существующими, избегая дубликатов
            const existingIds = new Set(prev.map((m) => m.id));
            const newMessages = data.messages.filter(
              (m: Message) => !existingIds.has(m.id)
            );
            
            // Если нет новых сообщений, возвращаем предыдущий массив без изменений
            if (newMessages.length === 0) {
              return prev;
            }
            
            return [...prev, ...newMessages];
          });

          // Обновляем ID последнего сообщения
          const lastMessage = data.messages[data.messages.length - 1];
          lastMessageIdRef.current = lastMessage.id;
        }
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError(err);
        }
      } finally {
        // Сбрасываем loading только после начальной загрузки
        if (isInitialLoadRef.current) {
          setIsLoading(false);
          isInitialLoadRef.current = false;
        }
        // Планируем следующий запрос с увеличенным интервалом
        if (!abortController.signal.aborted) {
          setTimeout(fetchMessages, 2000); // Увеличенный интервал для уменьшения нагрузки
        }
      }
    };

    // Загружаем начальные сообщения
    const loadInitialMessages = async () => {
      setIsLoading(true);
      try {
        const response = await fetch(`/api/chats/${chatId}/messages`);
        if (response.ok) {
          const data = await response.json();
          if (data.messages) {
            setMessages(data.messages);
            if (data.messages.length > 0) {
              lastMessageIdRef.current =
                data.messages[data.messages.length - 1].id;
            }
            // После загрузки начальных сообщений начинаем polling
            isInitialLoadRef.current = false;
            setIsLoading(false);
            fetchMessages();
          } else {
            // Если нет сообщений, все равно начинаем polling
            isInitialLoadRef.current = false;
            setIsLoading(false);
            fetchMessages();
          }
        } else {
          // Если ошибка, все равно начинаем polling
          isInitialLoadRef.current = false;
          setIsLoading(false);
          fetchMessages();
        }
      } catch (err) {
        console.error("Error loading initial messages:", err);
        // При ошибке все равно начинаем polling
        isInitialLoadRef.current = false;
        setIsLoading(false);
        fetchMessages();
      }
    };

    loadInitialMessages();

    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [chatId, enabled]);

  return { messages, isLoading, error };
}

