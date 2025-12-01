import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { LogoutButton } from "@/modules/auth";
import { ChatRoom } from "@/modules/chat";
import type { Chat, ChatParticipant } from "@/modules/chat/types";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { getCurrentUserId, isAuthenticated } from "@/shared/lib/auth";
import { prisma } from "@/shared/lib/prisma";

/**
 * Преобразует данные Prisma в тип Chat
 */
function transformChat(chat: {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  participants: Array<{
    id: string;
    userId: string;
    chatId: string;
    joinedAt: Date;
    user: {
      id: string;
      email: string;
      name: string | null;
    };
  }>;
}): Chat {
  return {
    id: chat.id,
    name: chat.name,
    createdAt: chat.createdAt.toISOString(),
    updatedAt: chat.updatedAt.toISOString(),
    participants: chat.participants.map(
      (p): ChatParticipant => ({
        id: p.id,
        userId: p.userId,
        chatId: p.chatId,
        joinedAt: p.joinedAt.toISOString(),
        user: p.user,
      })
    ),
  };
}

/**
 * Страница чата
 */
export default async function ChatPage({
  params,
}: {
  params: Promise<{ chatId: string }>;
}) {
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    redirect("/login");
  }

  const { chatId } = await params;
  const userId = await getCurrentUserId();

  if (!userId) {
    redirect("/login");
  }

  // Загружаем чат с участниками
  const chat = await prisma.chat.findUnique({
    where: { id: chatId },
    include: {
      participants: {
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
        },
      },
    },
  });

  if (!chat) {
    notFound();
  }

  // Проверяем, является ли пользователь участником
  const isParticipant = chat.participants.some((p) => p.userId === userId);

  if (!isParticipant) {
    // Автоматически добавляем пользователя в чат
    await prisma.chatParticipant.create({
      data: {
        userId,
        chatId,
      },
    });

    // Перезагружаем чат
    const updatedChat = await prisma.chat.findUnique({
      where: { id: chatId },
      include: {
        participants: {
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!updatedChat) {
      notFound();
    }

    const transformedUpdatedChat = transformChat(updatedChat);

    return (
      <div className="h-screen flex flex-col">
        <div className="flex items-center justify-between p-4 border-b shrink-0">
          <div className="flex items-center gap-4">
            <Link href="/chats">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="size-4" />
                <span className="sr-only">Назад к списку чатов</span>
              </Button>
            </Link>
            <h1 className="text-lg font-semibold">{updatedChat.name}</h1>
          </div>
          <LogoutButton />
        </div>
        <Card className="flex-1 m-4 flex flex-col overflow-hidden">
          <ChatRoom
            chat={transformedUpdatedChat}
            currentUserId={userId}
            participants={transformedUpdatedChat.participants}
          />
        </Card>
      </div>
    );
  }

  const transformedChat = transformChat(chat);

  return (
    <div className="h-screen flex flex-col">
      <div className="flex items-center justify-between p-4 border-b shrink-0">
        <div className="flex items-center gap-4">
          <Link href="/chats">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="size-4" />
              <span className="sr-only">Назад к списку чатов</span>
            </Button>
          </Link>
          <h1 className="text-lg font-semibold">{chat.name}</h1>
        </div>
        <LogoutButton />
      </div>
      <Card className="flex-1 m-4 flex flex-col overflow-hidden">
        <ChatRoom
          chat={transformedChat}
          currentUserId={userId}
          participants={transformedChat.participants}
        />
      </Card>
    </div>
  );
}
