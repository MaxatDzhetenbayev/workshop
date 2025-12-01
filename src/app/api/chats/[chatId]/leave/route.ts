import { NextRequest, NextResponse } from "next/server";

import { getCurrentUserId } from "@/shared/lib/auth";
import { prisma } from "@/shared/lib/prisma";

/**
 * POST /api/chats/[chatId]/leave
 * Выход из чата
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

    // Удаляем пользователя из чата
    await prisma.chatParticipant.deleteMany({
      where: {
        userId,
        chatId,
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Leave chat error:", error);
    return NextResponse.json(
      { error: "Ошибка при выходе из чата" },
      { status: 500 }
    );
  }
}
