import type { ChatParticipant } from "@/modules/chat/types";
import { cn } from "@/shared/lib/utils";

export interface ChatUserListProps {
  participants: ChatParticipant[];
  currentUserId?: string;
  className?: string;
}

/**
 * Компонент списка участников чата
 *
 * @param {ChatParticipant[]} participants - Список участников
 * @returns {JSX.Element} - Компонент списка участников чата
 */
export function ChatUserList({
  participants,
  currentUserId,
  className,
}: ChatUserListProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <h3 className="text-sm font-semibold mb-3">Участники ({participants.length})</h3>
      <div className="space-y-1">
        {participants.map((participant) => (
          <div
            key={participant.id}
            className={cn(
              "text-sm px-3 py-2 rounded-md",
              participant.userId === currentUserId
                ? "bg-primary/10 font-semibold"
                : "bg-muted/50"
            )}
          >
            <div className="font-medium">
              {participant.user.name || participant.user.email}
            </div>
            {participant.userId === currentUserId && (
              <div className="text-xs text-muted-foreground">Вы</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}


