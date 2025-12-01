import { memo } from "react";

import type { Message } from "@/modules/chat/types";
import { cn } from "@/shared/lib/utils";

export interface ChatMessageProps {
  message: Message;
  isOwn: boolean;
  className?: string;
}

/**
 * Компонент сообщения в чате
 *
 * @param message - Объект сообщения
 * @param isOwn - Является ли сообщение собственным
 * @param className - Дополнительные CSS классы
 */
export const ChatMessage = memo(function ChatMessage({
  message,
  isOwn,
  className,
}: ChatMessageProps) {
  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("ru-RU", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div
      className={cn("flex gap-2 mb-4", isOwn && "flex-row-reverse", className)}
    >
      <div
        className={cn(
          "max-w-[70%] sm:max-w-[60%] rounded-lg px-4 py-2",
          isOwn
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-foreground"
        )}
      >
        {!isOwn && (
          <div className="text-xs font-semibold mb-1 opacity-80">
            {message.user.name || message.user.email}
          </div>
        )}
        <div className="text-sm break-words">{message.content}</div>
        <div className="text-xs mt-1 opacity-70">
          {formatTime(message.createdAt)}
        </div>
      </div>
    </div>
  );
});
