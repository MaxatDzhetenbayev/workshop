import { redirect } from "next/navigation";

import { LoginForm } from "@/modules/auth/ui/components/login-form";
import { isAuthenticated } from "@/shared/lib/auth";

/**
 * Страница авторизации
 */
export default async function LoginPage() {
  const authenticated = await isAuthenticated();

  if (authenticated) {
    redirect("/chats");
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-background">
      <div className="w-full max-w-md">
        <LoginForm />
      </div>
    </div>
  );
}


