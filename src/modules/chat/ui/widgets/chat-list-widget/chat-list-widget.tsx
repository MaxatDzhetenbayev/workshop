"use client";

import { MessageSquare,Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect,useState } from "react";

import type { Chat } from "@/modules/chat/types";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { cn } from "@/shared/lib/utils";

export interface ChatListWidgetProps {
  currentUserId?: string;
  className?: string;
}

/**
 * Виджет списка чатов с возможностью создания нового
 *
 * @param {string} [currentUserId] - ID текущего пользователя
 * @returns {JSX.Element} - Виджет списка чатов
 */
export function ChatListWidget({
  currentUserId,
  className,
}: ChatListWidgetProps) {
  const router = useRouter();
  const [chats, setChats] = useState<Chat[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newChatName, setNewChatName] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  useEffect(() => {
    loadChats();
    // Обновляем список чатов каждые 5 секунд
    const interval = setInterval(loadChats, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadChats = async () => {
    try {
      const response = await fetch("/api/chats");
      if (response.ok) {
        const data = await response.json();
        setChats(data.chats || []);
      }
    } catch (error) {
      console.error("Error loading chats:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChatName.trim() || isCreating) return;

    setIsCreating(true);
    try {
      const response = await fetch("/api/chats", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: newChatName.trim() }),
      });

      if (response.ok) {
        const data = await response.json();
        setNewChatName("");
        setIsDialogOpen(false);
        router.push(`/chats/${data.chat.id}`);
      } else {
        const error = await response.json();
        alert(error.error || "Ошибка при создании чата");
      }
    } catch (error) {
      console.error("Error creating chat:", error);
      alert("Ошибка при создании чата");
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinChat = async (chatId: string) => {
    try {
      const response = await fetch(`/api/chats/${chatId}/join`, {
        method: "POST",
      });

      if (response.ok) {
        router.push(`/chats/${chatId}`);
      } else {
        const error = await response.json();
        if (error.error?.includes("уже являетесь")) {
          router.push(`/chats/${chatId}`);
        } else {
          alert(error.error || "Ошибка при присоединении к чату");
        }
      }
    } catch (error) {
      console.error("Error joining chat:", error);
      alert("Ошибка при присоединении к чату");
    }
  };

  const isParticipant = (chat: Chat) => {
    return chat.participants.some((p) => p.userId === currentUserId);
  };

  return (
    <div className={cn("space-y-4", className)}>
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Чаты</h2>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="size-4 mr-2" />
              Создать чат
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Создать новый чат</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateChat} className="space-y-4">
              <div>
                <Label htmlFor="chatName">Название чата</Label>
                <Input
                  id="chatName"
                  value={newChatName}
                  onChange={(e) => setNewChatName(e.target.value)}
                  placeholder="Введите название чата"
                  required
                  disabled={isCreating}
                />
              </div>
              <Button type="submit" disabled={isCreating} className="w-full">
                {isCreating ? "Создание..." : "Создать"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="text-center text-muted-foreground py-8">
          Загрузка чатов...
        </div>
      ) : chats.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            <MessageSquare className="size-12 mx-auto mb-4 opacity-50" />
            <p>Нет доступных чатов</p>
            <p className="text-sm mt-2">Создайте первый чат!</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {chats.map((chat) => {
            const isUserParticipant = isParticipant(chat);
            const lastMessage = chat.messages?.[0];

            return (
              <Card
                key={chat.id}
                className={cn(
                  "cursor-pointer hover:bg-accent transition-colors",
                  isUserParticipant && "border-primary"
                )}
                onClick={() => {
                  if (isUserParticipant) {
                    router.push(`/chats/${chat.id}`);
                  } else {
                    handleJoinChat(chat.id);
                  }
                }}
              >
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-lg">{chat.name}</CardTitle>
                    {isUserParticipant && (
                      <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                        Участник
                      </span>
                    )}
                  </div>
                </CardHeader>
                {lastMessage && (
                  <CardContent>
                    <p className="text-sm text-muted-foreground truncate">
                      {lastMessage.user.name || lastMessage.user.email}:{" "}
                      {lastMessage.content}
                    </p>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}


