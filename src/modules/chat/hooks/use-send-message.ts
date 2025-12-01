"use client";

import { useState } from "react";

import type { Message } from "@/modules/chat/types";

/**
 * Хук для отправки сообщения
 *
 * @param chatId - ID чата
 * @returns Объект с функцией отправки, загрузкой и ошибкой
 */
export function useSendMessage(chatId: string | null) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const sendMessage = async (content: string): Promise<Message | null> => {
    if (!chatId) {
      setError(new Error("Чат не выбран"));
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/chats/${chatId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content }),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Ошибка при отправке сообщения");
      }

      const data = await response.json();
      return data.message;
    } catch (err) {
      const error =
        err instanceof Error ? err : new Error("Неизвестная ошибка");
      setError(error);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  return { sendMessage, isLoading, error };
}
