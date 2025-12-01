import { NextRequest, NextResponse } from "next/server";

import { getCurrentUserId } from "@/shared/lib/auth";
import { prisma } from "@/shared/lib/prisma";

/**
 * POST /api/chats/[chatId]/join
 * Присоединение к чату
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

    // Проверяем существование чата
    const chat = await prisma.chat.findUnique({
      where: { id: chatId },
    });

    if (!chat) {
      return NextResponse.json({ error: "Чат не найден" }, { status: 404 });
    }

    // Проверяем, не является ли пользователь уже участником
    const existingParticipant = await prisma.chatParticipant.findUnique({
      where: {
        userId_chatId: {
          userId,
          chatId,
        },
      },
    });

    if (existingParticipant) {
      return NextResponse.json(
        { error: "Вы уже являетесь участником этого чата" },
        { status: 400 }
      );
    }

    // Добавляем пользователя в чат
    await prisma.chatParticipant.create({
      data: {
        userId,
        chatId,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Join chat error:", error);
    return NextResponse.json(
      { error: "Ошибка при присоединении к чату" },
      { status: 500 }
    );
  }
}
