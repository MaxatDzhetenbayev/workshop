import { redirect } from "next/navigation";

import { isAuthenticated } from "@/shared/lib/auth";

/**
 * Главная страница - перенаправляет на чаты или логин
 */
export default async function Home() {
  const authenticated = await isAuthenticated();

  if (authenticated) {
    redirect("/chats");
  } else {
    redirect("/login");
  }
}
