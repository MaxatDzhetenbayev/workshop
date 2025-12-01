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
  const lastMessageCreatedAtRef = useRef<string | null>(null);
  const isInitialLoadRef = useRef(true);

  useEffect(() => {
    if (!chatId || !enabled) {
      return;
    }

    // Сбрасываем флаги при смене чата
    isInitialLoadRef.current = true;
    lastMessageIdRef.current = null;
    lastMessageCreatedAtRef.current = null;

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
        if (lastMessageIdRef.current && lastMessageCreatedAtRef.current) {
          url.searchParams.set("lastMessageId", lastMessageIdRef.current);
          url.searchParams.set(
            "lastMessageCreatedAt",
            lastMessageCreatedAtRef.current
          );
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

          // Обновляем ID и createdAt последнего сообщения
          const lastMessage = data.messages[data.messages.length - 1];
          lastMessageIdRef.current = lastMessage.id;
          lastMessageCreatedAtRef.current = lastMessage.createdAt;
        }

        // Сбрасываем loading только после начальной загрузки
        if (isInitialLoadRef.current) {
          setIsLoading(false);
          isInitialLoadRef.current = false;
        }

        // Всегда сразу начинаем новый long polling запрос
        // Сервер сам будет ждать до 30 секунд, поэтому нет смысла делать задержку на клиенте
        if (!abortController.signal.aborted) {
          // Небольшая задержка для предотвращения слишком частых запросов
          setTimeout(fetchMessages, 100);
        }
      } catch (err) {
        if (err instanceof Error && err.name !== "AbortError") {
          setError(err);
        }
        // Сбрасываем loading только после начальной загрузки
        if (isInitialLoadRef.current) {
          setIsLoading(false);
          isInitialLoadRef.current = false;
        }
        // При ошибке делаем паузу перед повтором
        if (!abortController.signal.aborted) {
          setTimeout(fetchMessages, 2000);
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
              const lastMessage = data.messages[data.messages.length - 1];
              lastMessageIdRef.current = lastMessage.id;
              lastMessageCreatedAtRef.current = lastMessage.createdAt;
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
      } catch {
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

  /**
   * Добавляет сообщение в локальное состояние
   * Используется для оптимистичного обновления после отправки
   *
   * @param message - Сообщение для добавления
   */
  const addMessage = (message: Message) => {
    setMessages((prev) => {
      // Проверяем, нет ли уже такого сообщения
      if (prev.some((m) => m.id === message.id)) {
        return prev;
      }
      // Обновляем ID и createdAt последнего сообщения
      lastMessageIdRef.current = message.id;
      lastMessageCreatedAtRef.current = message.createdAt;
      return [...prev, message];
    });
  };

  return { messages, isLoading, error, addMessage };
}
