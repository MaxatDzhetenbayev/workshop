import { NextRequest, NextResponse } from "next/server";

import { createChatSchema } from "@/modules/chat/schemas";
import { getCurrentUserId } from "@/shared/lib/auth";
import { prisma } from "@/shared/lib/prisma";

/**
 * GET /api/chats
 * Получение списка всех чатов
 */
export async function GET() {
  try {
    const chats = await prisma.chat.findMany({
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
        messages: {
          take: 1,
          orderBy: { createdAt: "desc" },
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
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json({ chats });
  } catch (error) {
    console.error("Get chats error:", error);
    return NextResponse.json(
      { error: "Ошибка при получении чатов" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/chats
 * Создание нового чата
 */
export async function POST(request: NextRequest) {
  try {
    const userId = await getCurrentUserId();

    if (!userId) {
      return NextResponse.json(
        { error: "Необходима авторизация" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const validatedData = createChatSchema.parse(body);

    // Создаем чат и добавляем создателя как участника
    const chat = await prisma.chat.create({
      data: {
        name: validatedData.name,
        participants: {
          create: {
            userId,
          },
        },
      },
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

    return NextResponse.json({ chat }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.name === "ZodError") {
      return NextResponse.json(
        { error: "Некорректные данные", details: error },
        { status: 400 }
      );
    }

    console.error("Create chat error:", error);
    return NextResponse.json(
      { error: "Ошибка при создании чата" },
      { status: 500 }
    );
  }
}
