import { z } from "zod";

/**
 * Схема для создания чата
 */
export const createChatSchema = z.object({
  name: z.string().min(1, "Название чата обязательно"),
});

/**
 * Схема для отправки сообщения
 */
export const sendMessageSchema = z.object({
  content: z.string().min(1, "Сообщение не может быть пустым"),
});

export type CreateChatInput = z.infer<typeof createChatSchema>;
export type SendMessageInput = z.infer<typeof sendMessageSchema>;
