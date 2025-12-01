import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/shared/lib/prisma";

/**
 * GET /api/chats/[chatId]
 * Получение информации о чате
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const { chatId } = await params;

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
      return NextResponse.json({ error: "Чат не найден" }, { status: 404 });
    }

    return NextResponse.json({ chat });
  } catch (error) {
    console.error("Get chat error:", error);
    return NextResponse.json(
      { error: "Ошибка при получении чата" },
      { status: 500 }
    );
  }
}
