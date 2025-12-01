import { redirect } from "next/navigation";

import { LogoutButton } from "@/modules/auth";
import { ChatListWidget } from "@/modules/chat";
import { isAuthenticated } from "@/shared/lib/auth";

/**
 * Страница списка чатов
 */
export default async function ChatsPage() {
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-end mb-4">
          <LogoutButton />
        </div>
        <ChatListWidget />
      </div>
    </div>
  );
}

