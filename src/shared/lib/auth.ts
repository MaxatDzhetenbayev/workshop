import { cookies } from "next/headers";

/**
 * Получает ID текущего пользователя из cookies
 *
 * @returns ID пользователя или null
 */
export async function getCurrentUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get("userId")?.value || null;
}

/**
 * Проверяет, авторизован ли пользователь
 *
 * @returns true если пользователь авторизован
 */
export async function isAuthenticated(): Promise<boolean> {
  const userId = await getCurrentUserId();
  return !!userId;
}
