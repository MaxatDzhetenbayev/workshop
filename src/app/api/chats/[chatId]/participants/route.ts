import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/shared/lib/prisma";

/**
 * GET /api/chats/[chatId]/participants
 * Получение списка участников чата
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ chatId: string }> }
) {
  try {
    const { chatId } = await params;

    const participants = await prisma.chatParticipant.findMany({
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
      orderBy: { joinedAt: "asc" },
    });

    return NextResponse.json({ participants });
  } catch (error) {
    console.error("Get participants error:", error);
    return NextResponse.json(
      { error: "Ошибка при получении участников" },
      { status: 500 }
    );
  }
}
