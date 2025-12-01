import { cookies } from "next/headers";
import { NextResponse } from "next/server";

/**
 * POST /api/auth/logout
 * Выход пользователя
 */
export async function POST() {
  const cookieStore = await cookies();
  cookieStore.delete("userId");

  return NextResponse.json({ success: true });
}


