import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/shared/lib/prisma";
import { getCurrentUserId } from "@/shared/lib/auth";
import { sendMessageSchema } from "@/modules/chat/schemas";

const POLLING_TIMEOUT = 30000; // 30 секунд
const POLLING_INTERVAL = 1000; // 1 секунда

/**
 * GET /api/chats/[chatId]/messages
 * Long polling для получения новых сообщений
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const { chatId } = await params;
    const searchParams = request.nextUrl.searchParams;
    const lastMessageId = searchParams.get("lastMessageId");
    const lastMessageCreatedAt = searchParams.get("lastMessageCreatedAt");
    const startTime = Date.now();

    // Проверяем существование чата
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
    });

    if (!chat) {
      return NextResponse.json(
        { error: "Чат не найден" },
        { status: 404 }
      );
    }

    // Если нет lastMessageId, возвращаем все сообщения
    if (!lastMessageId) {
      const allMessages = await prisma.message.findMany({
        where: { chatId },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      });

      return NextResponse.json({ messages: allMessages });
    }

    // Long polling: ждем новые сообщения
    // Используем createdAt для более надежного сравнения (есть индекс [chatId, createdAt])
    let lastMessageCreatedAtDate: Date | null = null;
    
    // Если передан lastMessageCreatedAt, используем его
    if (lastMessageCreatedAt) {
      lastMessageCreatedAtDate = new Date(lastMessageCreatedAt);
    } else if (lastMessageId) {
      // Если не передан createdAt, но есть lastMessageId, находим сообщение и берем его createdAt
      const lastMessage = await prisma.message.findUnique({
        where: { id: lastMessageId },
        select: { createdAt: true },
      });
      if (lastMessage) {
        lastMessageCreatedAtDate = lastMessage.createdAt;
      } else {
        // Если сообщение не найдено, возвращаем все сообщения (начальная загрузка)
        const allMessages = await prisma.message.findMany({
          where: { chatId },
          include: {
            user: {
              select: {
                id: true,
                email: true,
                name: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        });
        return NextResponse.json({ messages: allMessages });
      }
    }

    // Если нет lastMessageCreatedAtDate, значит это первый запрос без lastMessageId
    // Такая ситуация уже обработана выше, но на всякий случай проверяем
    if (!lastMessageCreatedAtDate) {
      const allMessages = await prisma.message.findMany({
        where: { chatId },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      });
      return NextResponse.json({ messages: allMessages });
    }

    while (Date.now() - startTime < POLLING_TIMEOUT) {
      const messages = await prisma.message.findMany({
        where: {
          chatId,
          createdAt: { gt: lastMessageCreatedAtDate },
        },
        include: {
          user: {
            select: {
              id: true,
              email: true,
              name: true,
            },
          },
        },
        orderBy: { createdAt: "asc" },
      });

      // Если есть новые сообщения, возвращаем их
      if (messages.length > 0) {
        return NextResponse.json({ messages });
      }

      // Ждем перед следующей проверкой
      await new Promise((resolve) => setTimeout(resolve, POLLING_INTERVAL));
    }

    // Если таймаут, возвращаем пустой массив
    return NextResponse.json({ messages: [] });
  } catch (error) {
    console.error("Get messages error:", error);
    return NextResponse.json(
      { error: "Ошибка при получении сообщений" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/chats/[chatId]/messages
 * Отправка нового сообщения
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const userId = await getCurrentUserId();

    if (!userId) {
      return NextResponse.json(
        { error: "Необходима авторизация" },
        { status: 401 }
      );
    }

    const { chatId } = await params;
    const body = await request.json();
    const validatedData = sendMessageSchema.parse(body);

    // Проверяем, является ли пользователь участником чата
    const participant = await prisma.chatParticipant.findUnique({
      where: {
        userId_chatId: {
          userId,
          chatId,
        },
      },
    });

    if (!participant) {
      return NextResponse.json(
        { error: "Вы не являетесь участником этого чата" },
        { status: 403 }
      );
    }

    // Создаем сообщение
    const message = await prisma.message.create({
      data: {
        content: validatedData.content,
        userId,
        chatId,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            name: true,
          },
        },
      },
    });

    // Обновляем время последнего обновления чата
    await prisma.chat.update({
      where: { id: chatId },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({ message }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Некорректные данные", details: error },
        { status: 400 }
      );
    }

    console.error("Send message error:", error);
    return NextResponse.json(
      { error: "Ошибка при отправке сообщения" },
      { status: 500 }
    );
  }
}

